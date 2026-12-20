#[cfg(target_os = "windows")]
use std::fs::{File, OpenOptions};
use std::io::{Read, Write};
#[cfg(target_os = "linux")]
use std::os::unix::net::UnixStream;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc::{self, Receiver, Sender};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use serde::Deserialize;

use crate::smtc::MediaSnapshot;

const OP_HANDSHAKE: u32 = 0;
const OP_FRAME: u32 = 1;
const CROWN_BADGE_URL: &str =
    "https://raw.githubusercontent.com/madireis/SuperMusic/main/store-assets/supermusic-crown-badge.png";

#[derive(Debug, Clone, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WebTrackMeta {
    #[serde(default)]
    pub title: String,
    #[serde(default)]
    pub artist: String,
    #[serde(default)]
    pub album: String,
    #[serde(default)]
    pub artwork_url: String,
    #[serde(default)]
    pub hi_res_artwork_url: String,
    pub video_id: Option<String>,
    #[serde(default)]
    pub ytm_open: Option<bool>,
    #[serde(default)]
    pub session_active: Option<bool>,
    #[serde(default)]
    pub is_playing: bool,
    #[serde(default)]
    pub update_version: String,
    #[serde(default)]
    pub update_url: String,
}

#[cfg(target_os = "windows")]
type IpcStream = File;

#[cfg(target_os = "linux")]
type IpcStream = UnixStream;

fn app_dir() -> PathBuf {
    #[cfg(target_os = "windows")]
    let base = std::env::var_os("LOCALAPPDATA")
        .map(PathBuf::from)
        .unwrap_or_else(std::env::temp_dir);

    #[cfg(not(target_os = "windows"))]
    let base = std::env::var_os("XDG_DATA_HOME")
        .map(PathBuf::from)
        .or_else(|| std::env::var_os("HOME").map(|h| PathBuf::from(h).join(".local").join("share")))
        .unwrap_or_else(std::env::temp_dir);

    let dir = base.join("SuperMusicIsland");
    let _ = std::fs::create_dir_all(&dir);
    dir
}

fn discord_config_path() -> PathBuf {
    app_dir().join("discord_client_id.txt")
}

fn write_status(status: &str) {
    let _ = std::fs::write(app_dir().join("discord_status.txt"), status);
}

pub fn save_last_web_meta(raw: &str) {
    let _ = std::fs::write(app_dir().join("last_web_meta.json"), raw);
}

pub fn clear_last_web_meta() {
    let _ = std::fs::remove_file(app_dir().join("last_web_meta.json"));
}

pub fn save_client_id_from_args() {
    for arg in std::env::args() {
        if let Some(rest) = arg.strip_prefix("supermusic-island://discord/") {
            let clean = rest.trim_matches('/').trim();
            if !clean.is_empty() && clean.chars().all(|c| c.is_ascii_digit()) {
                let _ = std::fs::write(discord_config_path(), clean);
            }
        }
    }
}

pub fn load_client_id() -> Option<String> {
    if let Ok(env_id) = std::env::var("SUPERMUSIC_DISCORD_CLIENT_ID") {
        let clean = env_id.trim().to_string();
        if !clean.is_empty() {
            return Some(clean);
        }
    }
    let raw = std::fs::read_to_string(discord_config_path()).ok()?;
    let clean = raw.trim().to_string();
    if clean.is_empty() || !clean.chars().all(|c| c.is_ascii_digit()) {
        None
    } else {
        Some(clean)
    }
}

fn clamp_discord_text(input: &str, fallback: &str) -> String {
    let trimmed = input.trim();
    let base = if trimmed.is_empty() { fallback } else { trimmed };
    let mut out: String = base.chars().take(120).collect();
    if out.chars().count() < 2 {
        out.push(' ');
    }
    out
}

fn url_encode(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    for b in input.bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                out.push(b as char);
            }
            b' ' => out.push('+'),
            _ => out.push_str(&format!("%{:02X}", b)),
        }
    }
    out
}

fn write_ipc_frame(pipe: &mut IpcStream, op: u32, payload: &serde_json::Value) -> std::io::Result<()> {
    let body = serde_json::to_vec(payload)?;
    let mut header = [0u8; 8];
    header[0..4].copy_from_slice(&op.to_le_bytes());
    header[4..8].copy_from_slice(&(body.len() as u32).to_le_bytes());
    pipe.write_all(&header)?;
    pipe.write_all(&body)?;
    pipe.flush()
}

fn read_ipc_reply(pipe: &mut IpcStream) -> Option<String> {
    let mut header = [0u8; 8];
    pipe.read_exact(&mut header).ok()?;
    let len = u32::from_le_bytes([header[4], header[5], header[6], header[7]]) as usize;
    if len == 0 || len > 65536 {
        return None;
    }
    let mut buf = vec![0u8; len];
    pipe.read_exact(&mut buf).ok()?;
    String::from_utf8(buf).ok()
}

#[cfg(target_os = "windows")]
fn connect_discord_pipe(client_id: &str) -> Option<IpcStream> {
    for idx in 0..=9 {
        let path = format!("\\\\.\\pipe\\discord-ipc-{}", idx);
        if let Ok(mut file) = OpenOptions::new().read(true).write(true).open(&path) {
            let handshake = serde_json::json!({
                "v": 1,
                "client_id": client_id,
            });
            if write_ipc_frame(&mut file, OP_HANDSHAKE, &handshake).is_ok() {
                if let Some(reply) = read_ipc_reply(&mut file) {
                    if reply.contains("\"evt\":\"READY\"") {
                        write_status(&format!("Connected on discord-ipc-{}", idx));
                        return Some(file);
                    }
                    write_status(&format!("Handshake error: {}", reply));
                    return None;
                }
            }
        }
    }
    None
}

#[cfg(target_os = "linux")]
fn connect_discord_pipe(client_id: &str) -> Option<IpcStream> {
    let mut dirs = Vec::new();
    if let Ok(runtime) = std::env::var("XDG_RUNTIME_DIR") {
        let rt = PathBuf::from(&runtime);
        dirs.push(rt.clone());
        dirs.push(rt.join("app/com.discordapp.Discord"));
        dirs.push(rt.join("snap.discord"));
    }
    if let Ok(tmp) = std::env::var("TMPDIR") {
        dirs.push(PathBuf::from(tmp));
    }
    dirs.push(PathBuf::from("/tmp"));

    for dir in dirs {
        for idx in 0..=9 {
            let path = dir.join(format!("discord-ipc-{}", idx));
            if let Ok(mut stream) = UnixStream::connect(&path) {
                let _ = stream.set_read_timeout(Some(Duration::from_secs(2)));
                let _ = stream.set_write_timeout(Some(Duration::from_secs(2)));
                let handshake = serde_json::json!({
                    "v": 1,
                    "client_id": client_id,
                });
                if write_ipc_frame(&mut stream, OP_HANDSHAKE, &handshake).is_ok() {
                    if let Some(reply) = read_ipc_reply(&mut stream) {
                        if reply.contains("\"evt\":\"READY\"") {
                            write_status(&format!("Connected on {}", path.display()));
                            return Some(stream);
                        }
                        write_status(&format!("Handshake error: {}", reply));
                        return None;
                    }
                }
            }
        }
    }
    None
}

fn is_valid_https_url(url: &str) -> bool {
    url.starts_with("https://") && url.len() <= 250
}

fn is_verified_ytm_meta<'a>(
    snap: &MediaSnapshot,
    web_meta: Option<&'a WebTrackMeta>,
) -> Option<&'a WebTrackMeta> {
    let meta = web_meta?;
    if meta.ytm_open == Some(false) || meta.session_active == Some(false) || !meta.is_playing {
        return None;
    }
    let m_title = meta.title.trim();
    let s_title = snap.title.trim();
    if m_title.is_empty() || s_title.is_empty() {
        return None;
    }
    let matches = m_title.eq_ignore_ascii_case(s_title)
        || s_title.to_lowercase().contains(&m_title.to_lowercase())
        || m_title.to_lowercase().contains(&s_title.to_lowercase());
    if matches {
        Some(meta)
    } else {
        None
    }
}

fn send_activity(
    pipe: &mut IpcStream,
    enabled: bool,
    snap: &MediaSnapshot,
    web_meta: Option<&WebTrackMeta>,
    nonce: u64,
) -> std::io::Result<()> {
    let pid = std::process::id();
    let now_sec = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);

    // Strictly require verified YouTube Music metadata from the SuperMusic extension bridge
    // so normal YouTube videos, Spotify, or other browser/desktop media never trigger Discord RPC.
    let verified_meta = if enabled && snap.active && snap.is_playing && !snap.title.is_empty() {
        is_verified_ytm_meta(snap, web_meta)
    } else {
        None
    };

    let activity = if let Some(m) = verified_meta {
        let details = clamp_discord_text(&snap.title, "YouTube Music");
        let album_text = if !snap.album.is_empty() {
            snap.album.clone()
        } else {
            m.album.clone()
        };

        let artist_raw = if snap.artist.is_empty() {
            if !m.artist.is_empty() {
                m.artist.as_str()
            } else {
                "YouTube Music"
            }
        } else {
            snap.artist.as_str()
        };
        let state = clamp_discord_text(artist_raw, "YouTube Music");

        let mut obj = serde_json::json!({
            "type": 2,
            "status_display_type": 2,
            "details": details,
            "state": state,
        });

        if snap.duration_sec > 1.0 && snap.position_sec >= 0.0 {
            let elapsed = snap.position_sec.floor() as u64;
            let remaining = (snap.duration_sec - snap.position_sec).max(0.0).ceil() as u64;
            let start = now_sec.saturating_sub(elapsed);
            let end = now_sec.saturating_add(remaining);
            obj["timestamps"] = serde_json::json!({ "start": start, "end": end });
        }

        let fallback_yt = m
            .video_id
            .as_deref()
            .map(str::trim)
            .filter(|v| !v.is_empty() && v.len() <= 20)
            .map(|v| format!("https://i.ytimg.com/vi/{}/hqdefault.jpg", v))
            .unwrap_or_default();

        let cover = if is_valid_https_url(&m.hi_res_artwork_url) {
            m.hi_res_artwork_url.clone()
        } else if is_valid_https_url(&m.artwork_url) {
            m.artwork_url.clone()
        } else {
            fallback_yt
        };

        let large_label = if album_text.is_empty() {
            snap.title.clone()
        } else {
            format!("Album: {}", album_text)
        };

        if !cover.is_empty() {
            obj["assets"] = serde_json::json!({
                "large_image": cover,
                "large_text": clamp_discord_text(&large_label, "YouTube Music"),
                "small_image": CROWN_BADGE_URL,
                "small_text": "SuperMusic • YouTube Music",
            });
        } else {
            obj["assets"] = serde_json::json!({
                "large_image": CROWN_BADGE_URL,
                "large_text": clamp_discord_text(&large_label, "SuperMusic • YouTube Music"),
            });
        }

        let mut buttons = Vec::new();
        if let Some(ref vid) = m.video_id {
            let clean_vid = vid.trim();
            if !clean_vid.is_empty() && clean_vid.len() <= 20 {
                buttons.push(serde_json::json!({
                    "label": "Listen on YouTube Music",
                    "url": format!("https://music.youtube.com/watch?v={}", clean_vid),
                }));
            }
        }
        let q = url_encode(&format!("{} {} lyrics", snap.title, artist_raw));
        buttons.push(serde_json::json!({
            "label": "Search Lyrics",
            "url": format!("https://www.google.com/search?q={}", q),
        }));
        obj["buttons"] = serde_json::Value::Array(buttons);

        Some(obj)
    } else {
        None
    };

    let has_activity = activity.is_some();
    let payload = serde_json::json!({
        "cmd": "SET_ACTIVITY",
        "args": {
            "pid": pid,
            "activity": activity,
        },
        "nonce": format!("sm-{}", nonce),
    });

    write_ipc_frame(pipe, OP_FRAME, &payload)?;
    if let Some(reply) = read_ipc_reply(pipe) {
        if reply.contains("\"evt\":\"ERROR\"") {
            write_status(&format!("RPC Error: {}", reply));
        } else if has_activity {
            write_status("Connected & Syncing YouTube Music Rich Presence");
        } else {
            write_status("Connected (Waiting for YouTube Music playback)");
        }
    }
    Ok(())
}

pub fn spawn_discord_worker(
    discord_enabled: Arc<AtomicBool>,
    web_meta: Arc<Mutex<Option<WebTrackMeta>>>,
) -> Sender<MediaSnapshot> {
    let (tx, rx): (Sender<MediaSnapshot>, Receiver<MediaSnapshot>) = mpsc::channel();

    thread::spawn(move || {
        let mut pipe: Option<IpcStream> = None;
        let mut active_client_id: Option<String> = None;
        let mut latest_snap = MediaSnapshot::default();
        let mut last_sent_sig = String::new();
        let mut nonce: u64 = 1;

        loop {
            while let Ok(snap) = rx.try_recv() {
                latest_snap = snap;
            }

            let enabled = discord_enabled.load(Ordering::Relaxed);
            let cfg_id = load_client_id();

            if !enabled {
                if let Some(mut p) = pipe.take() {
                    let _ = send_activity(&mut p, false, &latest_snap, None, nonce);
                    nonce += 1;
                }
                write_status("Disabled from tray menu");
                active_client_id = None;
                last_sent_sig.clear();
                thread::sleep(Duration::from_millis(1200));
                continue;
            }

            let Some(client_id) = cfg_id else {
                if let Some(mut p) = pipe.take() {
                    let _ = send_activity(&mut p, false, &latest_snap, None, nonce);
                    nonce += 1;
                }
                write_status("Waiting for Discord App Client ID");
                active_client_id = None;
                last_sent_sig.clear();
                thread::sleep(Duration::from_millis(1500));
                continue;
            };

            if active_client_id.as_deref() != Some(client_id.as_str()) {
                pipe = None;
                active_client_id = Some(client_id.clone());
                last_sent_sig.clear();
            }

            if pipe.is_none() {
                pipe = connect_discord_pipe(&client_id);
                if pipe.is_none() {
                    thread::sleep(Duration::from_millis(3000));
                    continue;
                }
                last_sent_sig.clear();
            }

            let current_meta = web_meta.lock().ok().and_then(|g| g.clone());
            let verified_ytm = is_verified_ytm_meta(&latest_snap, current_meta.as_ref()).is_some();
            let art_sig = current_meta
                .as_ref()
                .map(|m| m.video_id.as_deref().unwrap_or(""))
                .unwrap_or("");

            let sig = format!(
                "{}|{}|{}|{}|{}|{}|{}",
                latest_snap.active,
                latest_snap.is_playing,
                verified_ytm,
                latest_snap.title,
                latest_snap.artist,
                art_sig,
                (latest_snap.position_sec / 5.0).floor() as i64
            );

            if sig != last_sent_sig {
                if let Some(ref mut p) = pipe {
                    if send_activity(
                        p,
                        true,
                        &latest_snap,
                        current_meta.as_ref(),
                        nonce,
                    )
                    .is_err()
                    {
                        pipe = None;
                        write_status("Discord pipe disconnected; reconnecting");
                    } else {
                        last_sent_sig = sig;
                        nonce += 1;
                    }
                }
            }

            thread::sleep(Duration::from_millis(900));
        }
    });

    tx
}
