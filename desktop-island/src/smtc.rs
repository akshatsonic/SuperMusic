use std::sync::mpsc::{self, Receiver, Sender};
use std::thread;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use base64::Engine as _;
use serde::Serialize;
use windows::Foundation::TimeSpan;
use windows::Media::Control::{
    GlobalSystemMediaTransportControlsSession,
    GlobalSystemMediaTransportControlsSessionManager,
    GlobalSystemMediaTransportControlsSessionPlaybackStatus,
};
use windows::Storage::Streams::{DataReader, IRandomAccessStreamReference};
use windows::Win32::System::Com::{CoInitializeEx, COINIT_MULTITHREADED};

use crate::audio;

#[derive(Debug, Clone, Serialize, PartialEq)]
pub struct MediaSnapshot {
    pub active: bool,
    pub title: String,
    pub artist: String,
    pub album: String,
    pub source_label: String,
    pub is_playing: bool,
    pub position_sec: f64,
    pub duration_sec: f64,
    pub updated_at_ms: u64,
    pub volume: u8,
    pub muted: bool,
    pub artwork_data_url: Option<String>,
    pub artwork_url: Option<String>,
}

impl Default for MediaSnapshot {
    fn default() -> Self {
        let vol = audio::get_volume_state();
        Self {
            active: false,
            title: String::new(),
            artist: String::new(),
            album: String::new(),
            source_label: String::new(),
            is_playing: false,
            position_sec: 0.0,
            duration_sec: 0.0,
            updated_at_ms: now_ms(),
            volume: vol.percent,
            muted: vol.muted,
            artwork_data_url: None,
            artwork_url: None,
        }
    }
}

#[derive(Debug, Clone)]
pub enum MediaCommand {
    PlayPause,
    Next,
    Previous,
    Seek(f64),
    SetVolume(u8),
    ToggleMute,
}

fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

fn session_score(session: &GlobalSystemMediaTransportControlsSession) -> i32 {
    let mut score = 0;

    if let Ok(info) = session.GetPlaybackInfo() {
        if let Ok(status) = info.PlaybackStatus() {
            if status == GlobalSystemMediaTransportControlsSessionPlaybackStatus::Playing {
                score += 100;
            } else if status == GlobalSystemMediaTransportControlsSessionPlaybackStatus::Paused {
                score += 40;
            }
        }
    }

    if let Ok(app_id) = session.SourceAppUserModelId() {
        let lower = app_id.to_string_lossy().to_lowercase();
        if lower.contains("youtube") || lower.contains("ytmusic") {
            score += 45;
        } else if lower.contains("chrome")
            || lower.contains("msedge")
            || lower.contains("brave")
            || lower.contains("opera")
            || lower.contains("firefox")
            || lower.contains("vivaldi")
        {
            score += 30;
        } else if lower.contains("spotify") {
            score += 15;
        }
    }

    score
}

fn format_source_label(app_id: &str) -> String {
    let lower = app_id.to_lowercase();
    if lower.contains("youtube") {
        "YouTube Music".to_string()
    } else if lower.contains("chrome") {
        "Chrome Media".to_string()
    } else if lower.contains("msedge") {
        "Edge Media".to_string()
    } else if lower.contains("brave") {
        "Brave Media".to_string()
    } else if lower.contains("firefox") {
        "Firefox Media".to_string()
    } else if lower.contains("spotify") {
        "Spotify".to_string()
    } else {
        "Windows Media".to_string()
    }
}

fn pick_best_session(
    manager: &GlobalSystemMediaTransportControlsSessionManager,
) -> Option<GlobalSystemMediaTransportControlsSession> {
    if let Ok(sessions) = manager.GetSessions() {
        let count = sessions.Size().unwrap_or(0);
        let mut best: Option<(i32, GlobalSystemMediaTransportControlsSession)> = None;
        for idx in 0..count {
            if let Ok(s) = sessions.GetAt(idx) {
                let sc = session_score(&s);
                if best.as_ref().map(|(b, _)| sc > *b).unwrap_or(true) {
                    best = Some((sc, s));
                }
            }
        }
        if let Some((sc, session)) = best {
            if sc > 0 {
                return Some(session);
            }
        }
    }
    manager.GetCurrentSession().ok()
}

fn read_thumbnail_data_url(thumb_ref: &IRandomAccessStreamReference) -> Option<String> {
    let stream = thumb_ref.OpenReadAsync().ok()?.get().ok()?;
    let size = stream.Size().ok()? as u32;
    if size == 0 || size > 2_500_000 {
        return None;
    }

    let reader = DataReader::CreateDataReader(&stream).ok()?;
    let loaded = reader.LoadAsync(size).ok()?.get().ok()? as usize;
    if loaded == 0 {
        return None;
    }

    let mut bytes = vec![0u8; loaded];
    reader.ReadBytes(&mut bytes).ok()?;

    let mime = if bytes.starts_with(&[0x89, 0x50, 0x4E, 0x47]) {
        "image/png"
    } else if bytes.starts_with(&[0x52, 0x49, 0x46, 0x46]) {
        "image/webp"
    } else {
        "image/jpeg"
    };

    let b64 = base64::engine::general_purpose::STANDARD.encode(&bytes);
    Some(format!("data:{};base64,{}", mime, b64))
}

fn ticks_to_secs(ticks: i64) -> f64 {
    if ticks <= 0 {
        0.0
    } else {
        (ticks as f64) / 10_000_000.0
    }
}

fn filetime_ticks_to_unix_ms(universal_time_100ns: i64) -> Option<u64> {
    // WinRT DateTime.UniversalTime is 100ns intervals since 1601-01-01
    const EPOCH_DIFF_100NS: i64 = 116_444_736_000_000_000;
    if universal_time_100ns <= EPOCH_DIFF_100NS {
        return None;
    }
    Some(((universal_time_100ns - EPOCH_DIFF_100NS) / 10_000) as u64)
}

#[derive(Default)]
struct ArtCache {
    key: String,
    prev_track_data: Option<String>,
    data: Option<String>,
    retries: u8,
    used_prev_fallback: bool,
}

fn read_snapshot(
    manager: &GlobalSystemMediaTransportControlsSessionManager,
    art: &mut ArtCache,
) -> MediaSnapshot {
    let vol = audio::get_volume_state();
    let Some(session) = pick_best_session(manager) else {
        art.key.clear();
        art.data = None;
        art.retries = 0;
        art.used_prev_fallback = false;
        return MediaSnapshot {
            volume: vol.percent,
            muted: vol.muted,
            ..MediaSnapshot::default()
        };
    };

    let source_label = session
        .SourceAppUserModelId()
        .map(|s| format_source_label(&s.to_string_lossy()))
        .unwrap_or_else(|_| "Windows Media".to_string());

    let playback_status = session
        .GetPlaybackInfo()
        .and_then(|p| p.PlaybackStatus())
        .unwrap_or(GlobalSystemMediaTransportControlsSessionPlaybackStatus::Closed);

    let is_playing =
        playback_status == GlobalSystemMediaTransportControlsSessionPlaybackStatus::Playing;

    let props = session
        .TryGetMediaPropertiesAsync()
        .ok()
        .and_then(|op| op.get().ok());

    let (title, artist, album) = if let Some(ref p) = props {
        (
            p.Title()
                .map(|s| s.to_string_lossy().trim().to_string())
                .unwrap_or_default(),
            p.Artist()
                .map(|s| s.to_string_lossy().trim().to_string())
                .unwrap_or_default(),
            p.AlbumTitle()
                .map(|s| s.to_string_lossy().trim().to_string())
                .unwrap_or_default(),
        )
    } else {
        (String::new(), String::new(), String::new())
    };

    let active = !title.is_empty()
        && playback_status != GlobalSystemMediaTransportControlsSessionPlaybackStatus::Closed
        && playback_status != GlobalSystemMediaTransportControlsSessionPlaybackStatus::Stopped;

    let art_key = format!("{}::{}", title, artist);
    if !active {
        if art.data.is_some() {
            art.prev_track_data = art.data.take();
        }
        art.key.clear();
        art.retries = 0;
        art.used_prev_fallback = false;
    } else {
        if art_key != art.key {
            if art.data.is_some() {
                art.prev_track_data = art.data.take();
            }
            art.key = art_key;
            art.data = None;
            art.retries = 0;
            art.used_prev_fallback = false;
        }

        // Browsers often update SMTC Title before asynchronously updating Thumbnail.
        // Retry reading the thumbnail while missing or while falling back to the
        // previous track's bytes during the first few polls after a track switch.
        if (art.data.is_none() || art.used_prev_fallback) && art.retries < 16 {
            art.retries = art.retries.saturating_add(1);
            let fetched = props
                .as_ref()
                .and_then(|p| p.Thumbnail().ok())
                .and_then(|t| read_thumbnail_data_url(&t));

            if let Some(fresh) = fetched {
                let is_stale_prev = art.prev_track_data.as_ref() == Some(&fresh);
                if !is_stale_prev {
                    art.data = Some(fresh);
                    art.used_prev_fallback = false;
                } else if art.retries >= 6 && art.data.is_none() {
                    art.data = Some(fresh);
                    art.used_prev_fallback = true;
                }
            }
        }
    }

    let mut position_sec = 0.0;
    let mut duration_sec = 0.0;
    let now = now_ms();

    if let Ok(timeline) = session.GetTimelineProperties() {
        let start = timeline.StartTime().map(|t| ticks_to_secs(t.Duration)).unwrap_or(0.0);
        let end = timeline.EndTime().map(|t| ticks_to_secs(t.Duration)).unwrap_or(0.0);
        let raw_pos = timeline.Position().map(|t| ticks_to_secs(t.Duration)).unwrap_or(0.0);
        duration_sec = (end - start).max(0.0);
        let mut adjusted = (raw_pos - start).max(0.0);

        if is_playing {
            if let Ok(last_updated) = timeline.LastUpdatedTime() {
                if let Some(lu_ms) = filetime_ticks_to_unix_ms(last_updated.UniversalTime) {
                    if now > lu_ms {
                        let delta_sec = ((now - lu_ms) as f64) / 1000.0;
                        if delta_sec < 600.0 {
                            adjusted += delta_sec;
                        }
                    }
                }
            }
        }
        position_sec = if duration_sec > 0.0 {
            adjusted.min(duration_sec)
        } else {
            adjusted
        };
    }

    MediaSnapshot {
        active,
        title,
        artist,
        album,
        source_label,
        is_playing,
        position_sec,
        duration_sec,
        updated_at_ms: now,
        volume: vol.percent,
        muted: vol.muted,
        artwork_data_url: art.data.clone(),
        artwork_url: None,
    }
}

fn execute_media_command(
    manager: &GlobalSystemMediaTransportControlsSessionManager,
    cmd: MediaCommand,
) {
    match cmd {
        MediaCommand::SetVolume(v) => {
            let _ = audio::set_volume_percent(v);
            return;
        }
        MediaCommand::ToggleMute => {
            let _ = audio::toggle_mute();
            return;
        }
        _ => {}
    }

    let Some(session) = pick_best_session(manager) else {
        return;
    };

    match cmd {
        MediaCommand::PlayPause => {
            if let Ok(op) = session.TryTogglePlayPauseAsync() {
                let _ = op.get();
            }
        }
        MediaCommand::Next => {
            if let Ok(op) = session.TrySkipNextAsync() {
                let _ = op.get();
            }
        }
        MediaCommand::Previous => {
            if let Ok(op) = session.TrySkipPreviousAsync() {
                let _ = op.get();
            }
        }
        MediaCommand::Seek(seconds) => {
            if seconds.is_finite() && seconds >= 0.0 {
                let start_ticks = session
                    .GetTimelineProperties()
                    .and_then(|t| t.StartTime())
                    .map(|t| t.Duration)
                    .unwrap_or(0);
                let target_ticks = start_ticks + (seconds * 10_000_000.0).round() as i64;
                if let Ok(op) = session.TryChangePlaybackPositionAsync(target_ticks) {
                    let _ = op.get();
                } else {
                    let _ = TimeSpan { Duration: target_ticks };
                }
            }
        }
        MediaCommand::SetVolume(_) | MediaCommand::ToggleMute => {}
    }
}

pub fn spawn_smtc_worker<F>(on_update: F) -> Sender<MediaCommand>
where
    F: Fn(MediaSnapshot) + Send + 'static,
{
    let (tx, rx): (Sender<MediaCommand>, Receiver<MediaCommand>) = mpsc::channel();

    thread::spawn(move || {
        unsafe {
            let _ = CoInitializeEx(None, COINIT_MULTITHREADED);
        }

        let manager = loop {
            match GlobalSystemMediaTransportControlsSessionManager::RequestAsync()
                .and_then(|op| op.get())
            {
                Ok(m) => break m,
                Err(_) => thread::sleep(Duration::from_secs(1)),
            }
        };

        let mut art_cache = ArtCache::default();
        let mut last_emitted: Option<MediaSnapshot> = None;

        loop {
            // Drain any pending user commands immediately
            let mut ran_command = false;
            while let Ok(cmd) = rx.try_recv() {
                execute_media_command(&manager, cmd);
                ran_command = true;
            }

            let snap = read_snapshot(&manager, &mut art_cache);

            let changed = match &last_emitted {
                None => true,
                Some(prev) => {
                    ran_command
                        || prev.active != snap.active
                        || prev.title != snap.title
                        || prev.artist != snap.artist
                        || prev.is_playing != snap.is_playing
                        || prev.volume != snap.volume
                        || prev.muted != snap.muted
                        || prev.artwork_data_url != snap.artwork_data_url
                        || (prev.duration_sec - snap.duration_sec).abs() >= 1.0
                        || (prev.position_sec - snap.position_sec).abs() >= 1.5
                }
            };

            if changed {
                on_update(snap.clone());
                last_emitted = Some(snap);
            }

            let awaiting_art = last_emitted
                .as_ref()
                .map(|s| {
                    s.active
                        && (s.artwork_data_url.is_none() || art_cache.used_prev_fallback)
                        && art_cache.retries < 16
                })
                .unwrap_or(false);

            let poll_wait = if awaiting_art {
                Duration::from_millis(250)
            } else if last_emitted.as_ref().map(|s| s.is_playing).unwrap_or(false) {
                Duration::from_millis(450)
            } else {
                Duration::from_millis(800)
            };

            if let Ok(cmd) = rx.recv_timeout(poll_wait) {
                execute_media_command(&manager, cmd);
                // Re-read quickly after a command for crisp UI feedback
                thread::sleep(Duration::from_millis(70));
                let after = read_snapshot(&manager, &mut art_cache);
                on_update(after.clone());
                last_emitted = Some(after);
            }
        }
    });

    tx
}
