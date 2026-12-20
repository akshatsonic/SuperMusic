#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct VolumeState {
    pub percent: u8,
    pub muted: bool,
}

impl Default for VolumeState {
    fn default() -> Self {
        Self {
            percent: 80,
            muted: false,
        }
    }
}

#[cfg(target_os = "windows")]
mod platform {
    use super::VolumeState;
    use windows::Win32::Media::Audio::Endpoints::IAudioEndpointVolume;
    use windows::Win32::Media::Audio::{
        eConsole, eRender, IMMDeviceEnumerator, MMDeviceEnumerator,
    };
    use windows::Win32::System::Com::{
        CoCreateInstance, CoInitializeEx, CLSCTX_ALL, COINIT_MULTITHREADED,
    };

    fn get_endpoint_volume() -> Option<IAudioEndpointVolume> {
        unsafe {
            let _ = CoInitializeEx(None, COINIT_MULTITHREADED);
            let enumerator: IMMDeviceEnumerator =
                CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL).ok()?;
            let device = enumerator.GetDefaultAudioEndpoint(eRender, eConsole).ok()?;
            device.Activate::<IAudioEndpointVolume>(CLSCTX_ALL, None).ok()
        }
    }

    pub fn get_volume_state() -> VolumeState {
        let Some(endpoint) = get_endpoint_volume() else {
            return VolumeState::default();
        };
        unsafe {
            let scalar = endpoint.GetMasterVolumeLevelScalar().unwrap_or(0.8);
            let muted = endpoint.GetMute().map(|b| b.as_bool()).unwrap_or(false);
            let percent = (scalar.clamp(0.0, 1.0) * 100.0).round() as u8;
            VolumeState { percent, muted }
        }
    }

    pub fn set_volume_percent(percent: u8) -> VolumeState {
        let clamped = percent.min(100);
        if let Some(endpoint) = get_endpoint_volume() {
            unsafe {
                let scalar = (clamped as f32) / 100.0;
                let _ = endpoint.SetMasterVolumeLevelScalar(scalar, std::ptr::null());
                if clamped > 0 {
                    let _ = endpoint.SetMute(false, std::ptr::null());
                }
            }
        }
        get_volume_state()
    }

    pub fn toggle_mute() -> VolumeState {
        if let Some(endpoint) = get_endpoint_volume() {
            unsafe {
                let muted = endpoint.GetMute().map(|b| b.as_bool()).unwrap_or(false);
                let _ = endpoint.SetMute(!muted, std::ptr::null());
            }
        }
        get_volume_state()
    }
}

#[cfg(target_os = "linux")]
mod platform {
    use std::process::Command;

    use super::VolumeState;

    fn wpctl_get_volume() -> Option<VolumeState> {
        let out = Command::new("wpctl")
            .args(["get-volume", "@DEFAULT_AUDIO_SINK@"])
            .output()
            .ok()?;
        if !out.status.success() {
            return None;
        }
        let text = String::from_utf8_lossy(&out.stdout);
        // Format: "Volume: 0.75" or "Volume: 0.75 [MUTED]"
        let muted = text.contains("[MUTED]");
        let scalar = text
            .split_whitespace()
            .nth(1)?
            .parse::<f32>()
            .ok()?;
        let percent = (scalar.clamp(0.0, 1.0) * 100.0).round() as u8;
        Some(VolumeState { percent, muted })
    }

    fn pactl_get_volume() -> Option<VolumeState> {
        let vol_out = Command::new("pactl")
            .args(["get-sink-volume", "@DEFAULT_SINK@"])
            .output()
            .ok()?;
        if !vol_out.status.success() {
            return None;
        }
        let vol_text = String::from_utf8_lossy(&vol_out.stdout);
        let percent = vol_text
            .split_whitespace()
            .find_map(|tok| tok.strip_suffix('%').and_then(|n| n.parse::<u8>().ok()))?
            .min(100);

        let mute_out = Command::new("pactl")
            .args(["get-sink-mute", "@DEFAULT_SINK@"])
            .output()
            .ok();
        let muted = mute_out
            .map(|o| String::from_utf8_lossy(&o.stdout).to_lowercase().contains("yes"))
            .unwrap_or(false);

        Some(VolumeState { percent, muted })
    }

    pub fn get_volume_state() -> VolumeState {
        wpctl_get_volume()
            .or_else(pactl_get_volume)
            .unwrap_or_default()
    }

    pub fn set_volume_percent(percent: u8) -> VolumeState {
        let clamped = percent.min(100);
        let scalar = format!("{:.2}", (clamped as f32) / 100.0);
        let wp_ok = Command::new("wpctl")
            .args(["set-volume", "@DEFAULT_AUDIO_SINK@", &scalar])
            .status()
            .map(|s| s.success())
            .unwrap_or(false);
        if wp_ok {
            if clamped > 0 {
                let _ = Command::new("wpctl")
                    .args(["set-mute", "@DEFAULT_AUDIO_SINK@", "0"])
                    .status();
            }
        } else {
            let pct_arg = format!("{}%", clamped);
            let _ = Command::new("pactl")
                .args(["set-sink-volume", "@DEFAULT_SINK@", &pct_arg])
                .status();
            if clamped > 0 {
                let _ = Command::new("pactl")
                    .args(["set-sink-mute", "@DEFAULT_SINK@", "0"])
                    .status();
            }
        }
        get_volume_state()
    }

    pub fn toggle_mute() -> VolumeState {
        let wp_ok = Command::new("wpctl")
            .args(["set-mute", "@DEFAULT_AUDIO_SINK@", "toggle"])
            .status()
            .map(|s| s.success())
            .unwrap_or(false);
        if !wp_ok {
            let _ = Command::new("pactl")
                .args(["set-sink-mute", "@DEFAULT_SINK@", "toggle"])
                .status();
        }
        get_volume_state()
    }
}

pub fn get_volume_state() -> VolumeState {
    platform::get_volume_state()
}

pub fn set_volume_percent(percent: u8) -> VolumeState {
    platform::set_volume_percent(percent)
}

pub fn toggle_mute() -> VolumeState {
    platform::toggle_mute()
}
