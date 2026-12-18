use windows::Win32::Media::Audio::Endpoints::IAudioEndpointVolume;
use windows::Win32::Media::Audio::{
    eConsole, eRender, IMMDeviceEnumerator, MMDeviceEnumerator,
};
use windows::Win32::System::Com::{
    CoCreateInstance, CoInitializeEx, CLSCTX_ALL, COINIT_MULTITHREADED,
};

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
