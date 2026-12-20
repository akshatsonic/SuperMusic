#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod audio;
mod autostart;
mod discord;
mod smtc;
mod tray;

use std::io::{Read as _, Write as _};
use std::net::TcpListener;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::{Duration, Instant};

use base64::Engine as _;
use tao::dpi::{LogicalPosition, LogicalSize};
use tao::event::{Event, WindowEvent};
use tao::event_loop::{ControlFlow, EventLoopBuilder, EventLoopProxy};
#[cfg(target_os = "linux")]
use tao::platform::unix::{WindowBuilderExtUnix, WindowExtUnix};
#[cfg(target_os = "windows")]
use tao::platform::windows::{WindowBuilderExtWindows, WindowExtWindows};
use tao::window::WindowBuilder;
#[cfg(target_os = "windows")]
use windows::core::{w, PCWSTR};
#[cfg(target_os = "windows")]
use windows::Win32::Foundation::{
    BOOL, ERROR_ALREADY_EXISTS, GetLastError, HWND, LPARAM, POINT, RECT,
};
#[cfg(target_os = "windows")]
use windows::Win32::System::Threading::CreateMutexW;
#[cfg(target_os = "windows")]
use windows::Win32::UI::Shell::ShellExecuteW;
#[cfg(target_os = "windows")]
use windows::Win32::UI::WindowsAndMessaging::{
    EnumWindows, GetCursorPos, GetWindowLongW, GetWindowRect, GetWindowTextW, IsIconic,
    IsWindowVisible, SetForegroundWindow, SetWindowLongW, SetWindowPos, ShowWindow,
    SystemParametersInfoW, GWL_EXSTYLE, HWND_TOPMOST, SPI_GETWORKAREA, SWP_NOACTIVATE, SWP_NOMOVE,
    SWP_NOSIZE, SW_HIDE, SW_RESTORE, SW_SHOWNOACTIVATE, SW_SHOWNORMAL,
    SYSTEM_PARAMETERS_INFO_UPDATE_FLAGS, WS_EX_NOACTIVATE, WS_EX_TOOLWINDOW, WS_EX_TOPMOST,
};
#[cfg(target_os = "linux")]
use wry::WebViewBuilderExtUnix;
use wry::{WebContext, WebViewBuilder};

use crate::smtc::{MediaCommand, MediaSnapshot};
use crate::tray::TrayAction;

// Tight DWM-transparent logical sizes (no SetWindowRgn so DWM per-pixel alpha stays 100% pure)
const COMPACT_W: f64 = 272.0;
const COMPACT_H: f64 = 56.0;
const COMPACT_HUD_H: f64 = 92.0;
const EXPANDED_W: f64 = 408.0;
const EXPANDED_H: f64 = 178.0;
const APP_VERSION: &str = "2.4.0";
const RELEASES_FALLBACK_URL: &str = "https://github.com/madireis/SuperMusic/releases/latest";

fn parse_semver(raw: &str) -> Vec<u32> {
    let trimmed = raw
        .trim()
        .trim_start_matches(['v', 'V'])
        .split(['-', '+'])
        .next()
        .unwrap_or("")
        .trim();
    if trimmed.is_empty() {
        return vec![0];
    }
    trimmed
        .split('.')
        .map(|s| s.parse::<u32>().unwrap_or(0))
        .collect()
}

fn is_newer_version(remote: &str, current: &str) -> bool {
    let r = parse_semver(remote);
    let c = parse_semver(current);
    let len = r.len().max(c.len());
    for i in 0..len {
        let rv = *r.get(i).unwrap_or(&0);
        let cv = *c.get(i).unwrap_or(&0);
        if rv > cv {
            return true;
        }
        if rv < cv {
            return false;
        }
    }
    false
}

fn sanitize_release_url(raw: &str) -> String {
    let trimmed = raw.trim();
    if trimmed.starts_with("https://github.com/madireis/SuperMusic/releases") {
        trimmed.to_string()
    } else {
        RELEASES_FALLBACK_URL.to_string()
    }
}

#[cfg(target_os = "windows")]
fn open_external_url(url: &str) {
    let safe = sanitize_release_url(url);
    let wide: Vec<u16> = safe.encode_utf16().chain(std::iter::once(0)).collect();
    unsafe {
        let _ = ShellExecuteW(
            None,
            w!("open"),
            PCWSTR(wide.as_ptr()),
            None,
            None,
            SW_SHOWNORMAL,
        );
    }
}

#[cfg(target_os = "linux")]
fn open_external_url(url: &str) {
    let safe = sanitize_release_url(url);
    let _ = std::process::Command::new("xdg-open").arg(safe).spawn();
}

const FONT_LATIN_BYTES: &[u8] = include_bytes!("../../public/fonts/plus-jakarta-sans.woff2");
const FONT_LATIN_EXT_BYTES: &[u8] = include_bytes!("../../public/fonts/plus-jakarta-sans-latin-ext.woff2");
const FONT_VIETNAMESE_BYTES: &[u8] = include_bytes!("../../public/fonts/plus-jakarta-sans-vietnamese.woff2");
const FONT_CYRILLIC_EXT_BYTES: &[u8] = include_bytes!("../../public/fonts/plus-jakarta-sans-cyrillic-ext.woff2");
const UI_HTML_TEMPLATE: &str = include_str!("ui.html");

#[derive(Debug)]
enum UserEvent {
    MediaUpdate(MediaSnapshot),
    WebMetaUpdated,
    Ipc(String),
    Tray(TrayAction),
}

fn build_font_face_rule(bytes: &[u8], unicode_range: &str) -> String {
    let b64 = base64::engine::general_purpose::STANDARD.encode(bytes);
    format!(
        "@font-face {{ font-family: 'Plus Jakarta Sans'; src: url('data:font/woff2;base64,{}') format('woff2'); font-weight: 200 800; font-style: normal; font-display: block; unicode-range: {}; }}",
        b64, unicode_range
    )
}

fn build_embedded_html() -> String {
    let font_face = [
        build_font_face_rule(
            FONT_CYRILLIC_EXT_BYTES,
            "U+0460-052F,U+1C80-1C8A,U+20B4,U+2DE0-2DFF,U+A640-A69F,U+FE2E-FE2F",
        ),
        build_font_face_rule(
            FONT_VIETNAMESE_BYTES,
            "U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB",
        ),
        build_font_face_rule(
            FONT_LATIN_EXT_BYTES,
            "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF",
        ),
        build_font_face_rule(
            FONT_LATIN_BYTES,
            "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
        ),
    ]
    .join("\n");
    UI_HTML_TEMPLATE.replace("/*__SM_FONT_FACE__*/", &font_face)
}

fn app_data_dir() -> PathBuf {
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

fn webview_data_dir() -> PathBuf {
    #[cfg(target_os = "windows")]
    let sub = "WebView2";
    #[cfg(not(target_os = "windows"))]
    let sub = "WebKit";

    let dir = app_data_dir().join(sub);
    let _ = std::fs::create_dir_all(&dir);
    dir
}

#[cfg(target_os = "windows")]
struct InstanceGuard;

#[cfg(target_os = "windows")]
fn ensure_single_instance() -> Option<InstanceGuard> {
    unsafe {
        let name: Vec<u16> = "Local\\SuperMusicHyperOSIslandMutex"
            .encode_utf16()
            .chain(std::iter::once(0))
            .collect();
        let _ = CreateMutexW(None, true, PCWSTR(name.as_ptr()));
        if GetLastError() != ERROR_ALREADY_EXISTS {
            Some(InstanceGuard)
        } else {
            None
        }
    }
}

#[cfg(target_os = "linux")]
struct InstanceGuard {
    _listener: std::os::unix::net::UnixListener,
    path: PathBuf,
}

#[cfg(target_os = "linux")]
impl Drop for InstanceGuard {
    fn drop(&mut self) {
        let _ = std::fs::remove_file(&self.path);
    }
}

#[cfg(target_os = "linux")]
fn ensure_single_instance() -> Option<InstanceGuard> {
    use std::os::unix::net::{UnixListener, UnixStream};

    let dir = std::env::var_os("XDG_RUNTIME_DIR")
        .map(PathBuf::from)
        .unwrap_or_else(std::env::temp_dir);
    let path = dir.join("supermusic-island.sock");

    if UnixStream::connect(&path).is_ok() {
        return None;
    }
    let _ = std::fs::remove_file(&path);
    match UnixListener::bind(&path) {
        Ok(listener) => Some(InstanceGuard {
            _listener: listener,
            path,
        }),
        Err(_) => None,
    }
}

#[cfg(target_os = "windows")]
mod win_platform {
    use super::*;

    /// Preserves tao's pure DwmEnableBlurBehindWindow transparency and only adds
    /// non-activating topmost tool-window flags (never calls DwmExtendFrameIntoClientArea or SetWindowRgn).
    pub fn configure_frameless_transparent_window(hwnd: HWND) {
        unsafe {
            let ex = GetWindowLongW(hwnd, GWL_EXSTYLE) as u32;
            let clean_ex = ex | WS_EX_TOOLWINDOW.0 | WS_EX_TOPMOST.0 | WS_EX_NOACTIVATE.0;
            SetWindowLongW(hwnd, GWL_EXSTYLE, clean_ex as i32);
        }
    }

    pub fn set_window_visible_noactivate(hwnd: HWND, webview: &wry::WebView, show: bool) {
        let _ = webview.set_visible(show);
        unsafe {
            if show {
                let _ = ShowWindow(hwnd, SW_SHOWNOACTIVATE);
                let _ = SetWindowPos(
                    hwnd,
                    HWND_TOPMOST,
                    0,
                    0,
                    0,
                    0,
                    SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE,
                );
            } else {
                let _ = ShowWindow(hwnd, SW_HIDE);
            }
        }
    }

    fn get_work_area() -> Option<RECT> {
        unsafe {
            let mut work = RECT::default();
            if SystemParametersInfoW(
                SPI_GETWORKAREA,
                0,
                Some((&mut work as *mut RECT).cast()),
                SYSTEM_PARAMETERS_INFO_UPDATE_FLAGS(0),
            )
            .is_ok()
            {
                Some(work)
            } else {
                None
            }
        }
    }

    pub fn snap_window_top_center(hwnd: HWND, logical_w: f64, logical_h: f64, scale_factor: f64) {
        unsafe {
            if let Some(work) = get_work_area() {
                let phys_w = (logical_w * scale_factor).round() as i32;
                let phys_h = (logical_h * scale_factor).round() as i32;
                let work_w = work.right - work.left;
                let x = work.left + (work_w - phys_w) / 2;
                let y = work.top;
                let _ = SetWindowPos(hwnd, HWND_TOPMOST, x, y, phys_w, phys_h, SWP_NOACTIVATE);
            }
        }
    }

    pub fn resize_preserving_center(
        hwnd: HWND,
        logical_w: f64,
        logical_h: f64,
        scale_factor: f64,
        custom_position: bool,
    ) {
        if !custom_position {
            snap_window_top_center(hwnd, logical_w, logical_h, scale_factor);
            return;
        }

        unsafe {
            let mut rect = RECT::default();
            if GetWindowRect(hwnd, &mut rect).is_ok() {
                let center_x = (rect.left + rect.right) / 2;
                let phys_w = (logical_w * scale_factor).round() as i32;
                let phys_h = (logical_h * scale_factor).round() as i32;
                let x = center_x - phys_w / 2;
                let y = rect.top;
                let _ = SetWindowPos(hwnd, HWND_TOPMOST, x, y, phys_w, phys_h, SWP_NOACTIVATE);
            }
        }
    }

    #[derive(Clone, Copy)]
    pub struct DragState {
        start_cursor_x: i32,
        start_cursor_y: i32,
        start_win_x: i32,
        start_win_y: i32,
    }

    pub fn begin_drag(hwnd: HWND) -> Option<DragState> {
        unsafe {
            let mut pt = POINT::default();
            let mut rect = RECT::default();
            if GetCursorPos(&mut pt).is_ok() && GetWindowRect(hwnd, &mut rect).is_ok() {
                Some(DragState {
                    start_cursor_x: pt.x,
                    start_cursor_y: pt.y,
                    start_win_x: rect.left,
                    start_win_y: rect.top,
                })
            } else {
                None
            }
        }
    }

    pub fn update_drag(
        hwnd: HWND,
        drag: DragState,
        current_logical_w: f64,
        scale_factor: f64,
    ) -> bool {
        unsafe {
            let mut pt = POINT::default();
            if GetCursorPos(&mut pt).is_err() {
                return false;
            }
            let mut x = drag.start_win_x + (pt.x - drag.start_cursor_x);
            let mut y = drag.start_win_y + (pt.y - drag.start_cursor_y);
            let mut snapped = false;

            if let Some(work) = get_work_area() {
                let phys_w = (current_logical_w * scale_factor).round() as i32;
                let center_x = work.left + ((work.right - work.left) - phys_w) / 2;
                let snap_dist = (20.0 * scale_factor).round() as i32;
                if (x - center_x).abs() <= snap_dist && (y - work.top).abs() <= snap_dist {
                    x = center_x;
                    y = work.top;
                    snapped = true;
                }
            }

            let _ = SetWindowPos(
                hwnd,
                HWND_TOPMOST,
                x,
                y,
                0,
                0,
                SWP_NOSIZE | SWP_NOACTIVATE,
            );
            snapped
        }
    }

    struct FindYtmWindowState {
        self_hwnd: isize,
        found: Option<HWND>,
    }

    unsafe extern "system" fn enum_ytm_window_proc(hwnd: HWND, lparam: LPARAM) -> BOOL {
        let state = &mut *(lparam.0 as *mut FindYtmWindowState);
        if (hwnd.0 as isize) == state.self_hwnd {
            return BOOL(1);
        }
        if !IsWindowVisible(hwnd).as_bool() {
            return BOOL(1);
        }
        let mut buf = [0u16; 256];
        let len = GetWindowTextW(hwnd, &mut buf);
        if len <= 0 {
            return BOOL(1);
        }
        let title = String::from_utf16_lossy(&buf[..len as usize]).to_lowercase();
        if title.contains("youtube music") {
            state.found = Some(hwnd);
            return BOOL(0);
        }
        BOOL(1)
    }

    pub fn open_youtube_music_page(self_hwnd: HWND) {
        unsafe {
            let mut state = FindYtmWindowState {
                self_hwnd: self_hwnd.0 as isize,
                found: None,
            };
            let _ = EnumWindows(
                Some(enum_ytm_window_proc),
                LPARAM((&mut state as *mut FindYtmWindowState) as isize),
            );

            if let Some(target) = state.found {
                if IsIconic(target).as_bool() {
                    let _ = ShowWindow(target, SW_RESTORE);
                }
                let _ = SetForegroundWindow(target);
                return;
            }

            let _ = ShellExecuteW(
                None,
                w!("open"),
                w!("https://music.youtube.com"),
                None,
                None,
                SW_SHOWNORMAL,
            );
        }
    }
}

#[cfg(target_os = "linux")]
mod linux_platform {
    use tao::dpi::{LogicalSize, PhysicalPosition};
    use tao::window::Window;

    pub fn set_window_visible_noactivate(window: &Window, webview: &wry::WebView, show: bool) {
        let _ = webview.set_visible(show);
        window.set_visible(show);
        if show {
            window.set_always_on_top(true);
        }
    }

    pub fn snap_window_top_center(
        window: &Window,
        logical_w: f64,
        logical_h: f64,
        scale_factor: f64,
    ) {
        window.set_inner_size(LogicalSize::new(logical_w, logical_h));
        if let Some(mon) = window.primary_monitor().or_else(|| window.current_monitor()) {
            let pos = mon.position();
            let size = mon.size();
            let phys_w = (logical_w * scale_factor).round() as i32;
            let x = pos.x + ((size.width as i32) - phys_w) / 2;
            let y = pos.y + (6.0 * scale_factor).round() as i32;
            window.set_outer_position(PhysicalPosition::new(x, y));
        }
        window.set_always_on_top(true);
    }

    pub fn resize_preserving_center(
        window: &Window,
        logical_w: f64,
        logical_h: f64,
        scale_factor: f64,
        custom_position: bool,
    ) {
        if !custom_position {
            snap_window_top_center(window, logical_w, logical_h, scale_factor);
            return;
        }
        let prev_pos = window.outer_position().ok();
        let prev_size = window.outer_size();
        window.set_inner_size(LogicalSize::new(logical_w, logical_h));
        if let Some(pos) = prev_pos {
            let center_x = pos.x + (prev_size.width as i32) / 2;
            let phys_w = (logical_w * scale_factor).round() as i32;
            let x = center_x - phys_w / 2;
            window.set_outer_position(PhysicalPosition::new(x, pos.y));
        }
        window.set_always_on_top(true);
    }

    pub fn begin_drag(window: &Window) {
        let _ = window.drag_window();
    }

    pub fn open_youtube_music_page() {
        let _ = std::process::Command::new("xdg-open")
            .arg("https://music.youtube.com")
            .spawn();
    }
}

#[cfg(target_os = "windows")]
use win_platform::DragState;

fn matching_web_artwork_url(
    snap: &MediaSnapshot,
    web_meta: &Arc<Mutex<Option<discord::WebTrackMeta>>>,
) -> Option<String> {
    if !snap.active || snap.title.trim().is_empty() {
        return None;
    }
    let guard = web_meta.lock().ok()?;
    let meta = guard.as_ref()?;
    let m_title = meta.title.trim();
    if m_title.is_empty() {
        return None;
    }
    let s_title = snap.title.trim();
    let matches = m_title.eq_ignore_ascii_case(s_title)
        || s_title.to_lowercase().contains(&m_title.to_lowercase())
        || m_title.to_lowercase().contains(&s_title.to_lowercase());
    if !matches {
        return None;
    }
    if meta.hi_res_artwork_url.starts_with("https://") {
        return Some(meta.hi_res_artwork_url.trim().to_string());
    }
    if meta.artwork_url.starts_with("https://") {
        return Some(meta.artwork_url.trim().to_string());
    }
    if let Some(ref vid) = meta.video_id {
        let v = vid.trim();
        if !v.is_empty() && v.len() <= 20 {
            return Some(format!("https://i.ytimg.com/vi/{}/hqdefault.jpg", v));
        }
    }
    None
}

fn spawn_web_meta_bridge(
    web_meta: Arc<Mutex<Option<discord::WebTrackMeta>>>,
    proxy: EventLoopProxy<UserEvent>,
) {
    thread::spawn(move || {
        let bridge_log = app_data_dir().join("bridge_status.txt");

        let listener = loop {
            match TcpListener::bind("127.0.0.1:47393") {
                Ok(l) => {
                    let _ = std::fs::write(&bridge_log, "Listening on 127.0.0.1:47393");
                    break l;
                }
                Err(e) => {
                    let _ = std::fs::write(&bridge_log, format!("Bind retry: {}", e));
                    thread::sleep(std::time::Duration::from_millis(1200));
                }
            }
        };

        for mut stream in listener.incoming().flatten() {
            let _ = stream.set_read_timeout(Some(std::time::Duration::from_millis(250)));
            let mut raw = Vec::with_capacity(4096);
            let mut chunk = [0u8; 2048];
            let mut content_len: Option<usize> = None;
            let mut header_end: Option<usize> = None;

            loop {
                match stream.read(&mut chunk) {
                    Ok(0) => break,
                    Ok(n) => {
                        raw.extend_from_slice(&chunk[..n]);
                        if header_end.is_none() {
                            if let Some(pos) = raw.windows(4).position(|w| w == b"\r\n\r\n") {
                                header_end = Some(pos + 4);
                                let headers = String::from_utf8_lossy(&raw[..pos]);
                                for line in headers.lines() {
                                    if let Some((k, v)) = line.split_once(':') {
                                        if k.trim().eq_ignore_ascii_case("content-length") {
                                            content_len = v.trim().parse::<usize>().ok();
                                        }
                                    }
                                }
                            }
                        }
                        if let (Some(hend), Some(clen)) = (header_end, content_len) {
                            if raw.len() >= hend + clen {
                                break;
                            }
                        } else if header_end.is_some() && content_len.is_none() {
                            break;
                        }
                        if raw.len() > 32768 {
                            break;
                        }
                    }
                    Err(_) => break,
                }
            }

            if let Some(hend) = header_end {
                let body_bytes = &raw[hend..];
                let body_str = String::from_utf8_lossy(body_bytes);
                if let Ok(meta) = serde_json::from_str::<discord::WebTrackMeta>(body_str.trim()) {
                    let is_closed =
                        meta.ytm_open == Some(false) || meta.session_active == Some(false);
                    if is_closed {
                        discord::clear_last_web_meta();
                    } else {
                        discord::save_last_web_meta(&body_str);
                    }
                    let _ = std::fs::write(
                        &bridge_log,
                        format!(
                            "Received: {} ({:?}, ytm={:?}, active={:?})",
                            meta.title, meta.video_id, meta.ytm_open, meta.session_active
                        ),
                    );
                    if let Ok(mut guard) = web_meta.lock() {
                        *guard = Some(meta);
                    }
                    let _ = proxy.send_event(UserEvent::WebMetaUpdated);
                }
            }
            let _ = stream.write_all(
                b"HTTP/1.1 200 OK\r\nAccess-Control-Allow-Origin: *\r\nAccess-Control-Allow-Methods: POST, OPTIONS\r\nConnection: close\r\nContent-Length: 2\r\n\r\nok",
            );
            let _ = stream.flush();
            // Let client close first when possible to avoid server-side TIME_WAIT on 47393
            let mut drain = [0u8; 16];
            let _ = stream.read(&mut drain);
        }
    });
}

fn push_snapshot(webview: &wry::WebView, snap: &MediaSnapshot) {
    if let Ok(json) = serde_json::to_string(snap) {
        let js = format!("window.__smUpdate && window.__smUpdate({});", json);
        let _ = webview.evaluate_script(&js);
    }
}

fn main() {
    #[cfg(target_os = "linux")]
    {
        // Prefer X11/XWayland when DISPLAY is available so KWin/compositors honor
        // exact top-center positioning, always-on-top, skip-taskbar, and alpha transparency.
        if std::env::var_os("GDK_BACKEND").is_none() && std::env::var_os("DISPLAY").is_some() {
            std::env::set_var("GDK_BACKEND", "x11");
        }
    }

    discord::save_client_id_from_args();
    autostart::register_url_protocol();

    let Some(_instance_guard) = ensure_single_instance() else {
        return;
    };

    let force_show = std::env::args().any(|a| a == "--show");

    let event_loop = EventLoopBuilder::<UserEvent>::with_user_event().build();
    let proxy_ipc = event_loop.create_proxy();
    let proxy_smtc = event_loop.create_proxy();
    let proxy_meta = event_loop.create_proxy();
    let proxy_tray = event_loop.create_proxy();

    let wb = WindowBuilder::new()
        .with_title("SuperMusic Island")
        .with_decorations(false)
        .with_transparent(true)
        .with_always_on_top(true)
        .with_resizable(false)
        .with_focused(false)
        .with_visible(false)
        .with_inner_size(LogicalSize::new(COMPACT_W, COMPACT_H))
        .with_position(LogicalPosition::new(0.0, 0.0));

    #[cfg(target_os = "windows")]
    let wb = wb.with_undecorated_shadow(false).with_skip_taskbar(true);

    #[cfg(target_os = "linux")]
    let wb = wb.with_skip_taskbar(true);

    let window = wb
        .build(&event_loop)
        .expect("Failed to create SuperMusic Island window");

    #[cfg(target_os = "windows")]
    let hwnd = HWND(window.hwnd() as *mut std::ffi::c_void);
    let scale_factor = window.scale_factor();

    #[cfg(target_os = "windows")]
    {
        win_platform::configure_frameless_transparent_window(hwnd);
        win_platform::snap_window_top_center(hwnd, COMPACT_W, COMPACT_H, scale_factor);
    }
    #[cfg(target_os = "linux")]
    {
        linux_platform::snap_window_top_center(&window, COMPACT_W, COMPACT_H, scale_factor);
    }

    let mut web_context = WebContext::new(Some(webview_data_dir()));
    let html = build_embedded_html();
    let webview_builder = WebViewBuilder::with_web_context(&mut web_context)
        .with_transparent(true)
        .with_devtools(cfg!(debug_assertions))
        .with_html(html)
        .with_ipc_handler(move |req| {
            let _ = proxy_ipc.send_event(UserEvent::Ipc(req.body().to_string()));
        });

    #[cfg(target_os = "windows")]
    let webview = webview_builder
        .build(&window)
        .expect("Failed to initialize WebView2");

    #[cfg(target_os = "linux")]
    let webview = webview_builder
        .build_gtk(window.default_vbox().expect("Failed to get GTK vbox"))
        .expect("Failed to initialize WebKitGTK");

    #[cfg(target_os = "windows")]
    let set_visible = |show: bool| win_platform::set_window_visible_noactivate(hwnd, &webview, show);
    #[cfg(target_os = "linux")]
    let set_visible = |show: bool| linux_platform::set_window_visible_noactivate(&window, &webview, show);

    set_visible(force_show);

    let cmd_tx = smtc::spawn_smtc_worker(move |snap| {
        let _ = proxy_smtc.send_event(UserEvent::MediaUpdate(snap));
    });

    let visible_flag = Arc::new(AtomicBool::new(force_show));
    let auto_hide_flag = Arc::new(AtomicBool::new(!force_show));
    let discord_flag = Arc::new(AtomicBool::new(true));
    let pending_update: Arc<Mutex<Option<(String, String)>>> = Arc::new(Mutex::new(None));
    let web_meta = Arc::new(Mutex::new(None));
    spawn_web_meta_bridge(Arc::clone(&web_meta), proxy_meta);
    let discord_tx = discord::spawn_discord_worker(Arc::clone(&discord_flag), Arc::clone(&web_meta));
    let mut manually_hidden = false;
    let mut ytm_session_live = false;
    let mut inactive_since: Option<Instant> = None;
    let mut custom_position = false;
    let mut is_expanded = false;
    let mut hud_open = false;
    #[cfg(target_os = "windows")]
    let mut drag_state: Option<DragState> = None;
    let mut last_snapshot: Option<MediaSnapshot> = None;

    let current_size = |exp: bool, hud: bool| -> (f64, f64) {
        if exp {
            (EXPANDED_W, EXPANDED_H)
        } else if hud {
            (COMPACT_W, COMPACT_HUD_H)
        } else {
            (COMPACT_W, COMPACT_H)
        }
    };

    tray::spawn_tray(
        Arc::clone(&visible_flag),
        Arc::clone(&auto_hide_flag),
        Arc::clone(&discord_flag),
        Arc::clone(&pending_update),
        move |action| {
            let _ = proxy_tray.send_event(UserEvent::Tray(action));
        },
    );

    let compute_should_show = |manually_hidden: bool,
                               auto_hide: bool,
                               ytm_live: bool,
                               snap_active: bool|
     -> bool { !manually_hidden && (!auto_hide || (ytm_live && snap_active)) };

    event_loop.run(move |event, _, control_flow| {
        *control_flow = ControlFlow::Wait;
        let _guard_ref = &_instance_guard;

        let apply_visible = |show: bool| {
            #[cfg(target_os = "windows")]
            win_platform::set_window_visible_noactivate(hwnd, &webview, show);
            #[cfg(target_os = "linux")]
            linux_platform::set_window_visible_noactivate(&window, &webview, show);
        };

        let snap_top_center = |w: f64, h: f64, scale: f64| {
            #[cfg(target_os = "windows")]
            win_platform::snap_window_top_center(hwnd, w, h, scale);
            #[cfg(target_os = "linux")]
            linux_platform::snap_window_top_center(&window, w, h, scale);
        };

        let resize_center = |w: f64, h: f64, scale: f64, custom_pos: bool| {
            #[cfg(target_os = "windows")]
            win_platform::resize_preserving_center(hwnd, w, h, scale, custom_pos);
            #[cfg(target_os = "linux")]
            linux_platform::resize_preserving_center(&window, w, h, scale, custom_pos);
        };

        match event {
            Event::UserEvent(UserEvent::MediaUpdate(mut snap)) => {
                if snap.active {
                    inactive_since = None;
                } else if ytm_session_live && inactive_since.is_none() {
                    inactive_since = Some(Instant::now());
                }

                if let Some(web_url) = matching_web_artwork_url(&snap, &web_meta) {
                    snap.artwork_url = Some(web_url);
                }
                let auto_hide = auto_hide_flag.load(Ordering::Relaxed);
                let should_show =
                    compute_should_show(manually_hidden, auto_hide, ytm_session_live, snap.active);
                let currently_visible = visible_flag.load(Ordering::Relaxed);
                if should_show != currently_visible {
                    apply_visible(should_show);
                    visible_flag.store(should_show, Ordering::Relaxed);
                    if should_show && !custom_position {
                        let (w, h) = current_size(is_expanded, hud_open);
                        snap_top_center(w, h, window.scale_factor());
                    }
                }

                push_snapshot(&webview, &snap);
                let discord_snap = if !auto_hide || ytm_session_live {
                    snap.clone()
                } else {
                    MediaSnapshot::default()
                };
                let _ = discord_tx.send(discord_snap);
                last_snapshot = Some(snap);
            }

            Event::UserEvent(UserEvent::WebMetaUpdated) => {
                let meta_opt = web_meta.lock().ok().and_then(|g| g.clone());
                if let Some(ref meta) = meta_opt {
                    let clean_ver = meta.update_version.trim().trim_start_matches(['v', 'V']);
                    let next_update =
                        if !clean_ver.is_empty() && is_newer_version(clean_ver, APP_VERSION) {
                            Some((clean_ver.to_string(), sanitize_release_url(&meta.update_url)))
                        } else {
                            None
                        };
                    if let Ok(mut u) = pending_update.lock() {
                        *u = next_update;
                    }
                }
                let explicit_closed = meta_opt
                    .as_ref()
                    .map(|m| m.ytm_open == Some(false) || m.session_active == Some(false))
                    .unwrap_or(false);
                let explicit_live = meta_opt
                    .as_ref()
                    .map(|m| {
                        m.ytm_open == Some(true)
                            && (m.session_active == Some(true) || m.is_playing)
                    })
                    .unwrap_or(false);

                if explicit_closed {
                    ytm_session_live = false;
                    manually_hidden = false;
                    inactive_since = None;
                    is_expanded = false;
                    hud_open = false;
                    if let Ok(mut guard) = web_meta.lock() {
                        *guard = None;
                    }
                    discord::clear_last_web_meta();
                    let _ = discord_tx.send(MediaSnapshot::default());
                    let closed_snap = MediaSnapshot::default();
                    push_snapshot(&webview, &closed_snap);
                    last_snapshot = Some(closed_snap);
                } else if explicit_live {
                    if !ytm_session_live {
                        manually_hidden = false;
                    }
                    ytm_session_live = true;
                }

                let snap_active = last_snapshot.as_ref().map(|s| s.active).unwrap_or(false);
                let auto_hide = auto_hide_flag.load(Ordering::Relaxed);
                let should_show = compute_should_show(
                    manually_hidden,
                    auto_hide,
                    ytm_session_live,
                    snap_active,
                );
                let currently_visible = visible_flag.load(Ordering::Relaxed);
                if should_show != currently_visible {
                    apply_visible(should_show);
                    visible_flag.store(should_show, Ordering::Relaxed);
                    if should_show && !custom_position {
                        let (w, h) = current_size(is_expanded, hud_open);
                        snap_top_center(w, h, window.scale_factor());
                    }
                }

                if let Some(ref mut snap) = last_snapshot {
                    if let Some(next_url) = matching_web_artwork_url(snap, &web_meta) {
                        if snap.artwork_url.as_deref() != Some(next_url.as_str()) {
                            snap.artwork_url = Some(next_url);
                            push_snapshot(&webview, snap);
                        }
                    }
                    if explicit_live {
                        let _ = discord_tx.send(snap.clone());
                    }
                }
            }

            Event::UserEvent(UserEvent::Ipc(msg)) => {
                if msg == "ready" {
                    if let Some(ref snap) = last_snapshot {
                        push_snapshot(&webview, snap);
                    }
                } else if msg == "expand" {
                    is_expanded = true;
                    let (w, h) = current_size(is_expanded, hud_open);
                    resize_center(w, h, window.scale_factor(), custom_position);
                } else if msg == "collapse" {
                    is_expanded = false;
                    let (w, h) = current_size(is_expanded, hud_open);
                    resize_center(w, h, window.scale_factor(), custom_position);
                } else if msg == "hud_show" {
                    hud_open = true;
                    let (w, h) = current_size(is_expanded, hud_open);
                    resize_center(w, h, window.scale_factor(), custom_position);
                } else if msg == "hud_hide" {
                    hud_open = false;
                    let (w, h) = current_size(is_expanded, hud_open);
                    resize_center(w, h, window.scale_factor(), custom_position);
                } else if msg == "drag_start" {
                    #[cfg(target_os = "windows")]
                    {
                        drag_state = win_platform::begin_drag(hwnd);
                    }
                    #[cfg(target_os = "linux")]
                    {
                        linux_platform::begin_drag(&window);
                        custom_position = true;
                    }
                } else if msg == "drag_move" {
                    #[cfg(target_os = "windows")]
                    if let Some(drag) = drag_state {
                        let (w, _) = current_size(is_expanded, hud_open);
                        let snapped =
                            win_platform::update_drag(hwnd, drag, w, window.scale_factor());
                        custom_position = !snapped;
                    }
                } else if msg == "drag_end" {
                    #[cfg(target_os = "windows")]
                    {
                        drag_state = None;
                    }
                } else if msg == "recenter" {
                    custom_position = false;
                    let (w, h) = current_size(is_expanded, hud_open);
                    snap_top_center(w, h, window.scale_factor());
                } else if msg == "open_ytm" {
                    #[cfg(target_os = "windows")]
                    win_platform::open_youtube_music_page(hwnd);
                    #[cfg(target_os = "linux")]
                    linux_platform::open_youtube_music_page();
                } else if msg == "playpause" {
                    let _ = cmd_tx.send(MediaCommand::PlayPause);
                } else if msg == "next" {
                    let _ = cmd_tx.send(MediaCommand::Next);
                } else if msg == "prev" {
                    let _ = cmd_tx.send(MediaCommand::Previous);
                } else if msg == "mute" {
                    let _ = cmd_tx.send(MediaCommand::ToggleMute);
                } else if msg == "hide" {
                    manually_hidden = true;
                    is_expanded = false;
                    hud_open = false;
                    apply_visible(false);
                    visible_flag.store(false, Ordering::Relaxed);
                } else if let Some(rest) = msg.strip_prefix("volume:") {
                    if let Ok(v) = rest.parse::<u8>() {
                        let _ = cmd_tx.send(MediaCommand::SetVolume(v));
                    }
                } else if let Some(rest) = msg.strip_prefix("seek:") {
                    if let Ok(sec) = rest.parse::<f64>() {
                        let _ = cmd_tx.send(MediaCommand::Seek(sec));
                    }
                }
            }

            Event::UserEvent(UserEvent::Tray(action)) => match action {
                TrayAction::ToggleShow => {
                    let next = !visible_flag.load(Ordering::Relaxed);
                    manually_hidden = !next;
                    apply_visible(next);
                    visible_flag.store(next, Ordering::Relaxed);
                    if next && !custom_position {
                        let (w, h) = current_size(is_expanded, hud_open);
                        snap_top_center(w, h, window.scale_factor());
                    }
                }
                TrayAction::ToggleAutoHide => {
                    let next = !auto_hide_flag.load(Ordering::Relaxed);
                    auto_hide_flag.store(next, Ordering::Relaxed);
                    let is_active = last_snapshot.as_ref().map(|s| s.active).unwrap_or(false);
                    let should_show =
                        compute_should_show(manually_hidden, next, ytm_session_live, is_active);
                    apply_visible(should_show);
                    visible_flag.store(should_show, Ordering::Relaxed);
                }
                TrayAction::ToggleDiscordRpc => {
                    let next = !discord_flag.load(Ordering::Relaxed);
                    discord_flag.store(next, Ordering::Relaxed);
                }
                TrayAction::Recenter => {
                    manually_hidden = false;
                    custom_position = false;
                    apply_visible(true);
                    visible_flag.store(true, Ordering::Relaxed);
                    let (w, h) = current_size(is_expanded, hud_open);
                    snap_top_center(w, h, window.scale_factor());
                }
                TrayAction::DownloadUpdate => {
                    let url = pending_update
                        .lock()
                        .ok()
                        .and_then(|g| g.as_ref().map(|(_, u)| u.clone()))
                        .unwrap_or_else(|| RELEASES_FALLBACK_URL.to_string());
                    open_external_url(&url);
                }
                TrayAction::Quit => {
                    *control_flow = ControlFlow::Exit;
                }
            },

            Event::WindowEvent {
                event: WindowEvent::ScaleFactorChanged { scale_factor, .. },
                ..
            } => {
                let (w, h) = current_size(is_expanded, hud_open);
                resize_center(w, h, scale_factor, custom_position);
            }

            Event::WindowEvent {
                event: WindowEvent::CloseRequested,
                ..
            } => {
                *control_flow = ControlFlow::Exit;
            }

            _ => {}
        }

        if let Some(since) = inactive_since {
            if *control_flow != ControlFlow::Exit {
                let deadline = since + Duration::from_secs(3);
                if Instant::now() >= deadline {
                    inactive_since = None;
                    ytm_session_live = false;
                    manually_hidden = false;
                    is_expanded = false;
                    hud_open = false;
                    if let Ok(mut guard) = web_meta.lock() {
                        *guard = None;
                    }
                    discord::clear_last_web_meta();
                    let _ = discord_tx.send(MediaSnapshot::default());
                    let auto_hide = auto_hide_flag.load(Ordering::Relaxed);
                    let should_show =
                        compute_should_show(manually_hidden, auto_hide, false, false);
                    if should_show != visible_flag.load(Ordering::Relaxed) {
                        apply_visible(should_show);
                        visible_flag.store(should_show, Ordering::Relaxed);
                    }
                } else {
                    *control_flow = ControlFlow::WaitUntil(deadline);
                }
            }
        }
    });
}
