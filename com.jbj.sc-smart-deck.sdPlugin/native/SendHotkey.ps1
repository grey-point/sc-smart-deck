param([Parameter(Mandatory=$true)][string]$Codes, [ValidateRange(40,1500)][int]$HoldMs=60)
$ErrorActionPreference = 'Stop'

# Only the VK list from input.js is accepted; never evaluate arbitrary scripts.
if ($Codes -notmatch '^\d{1,3}(,\d{1,3}){0,3}$') { throw 'Invalid keycode sequence.' }
$keys = @($Codes.Split(',') | ForEach-Object { [int]$_ })
if ($keys.Count -lt 1 -or $keys.Count -gt 4) { throw 'Invalid key count.' }
foreach ($k in $keys) { if ($k -lt 1 -or $k -gt 255) { throw 'Invalid Windows virtual-key code.' } }

Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using System.Diagnostics;
using System.Threading;

public static class SCSmartDeckInput {
  [StructLayout(LayoutKind.Sequential)] public struct KEYBDINPUT {
    public ushort wVk;
    public ushort wScan;
    public uint dwFlags;
    public uint time;
    public IntPtr dwExtraInfo;
  }
  [StructLayout(LayoutKind.Sequential)] public struct MOUSEINPUT {
    public int dx,dy;
    public uint mouseData,dwFlags,time;
    public IntPtr dwExtraInfo;
  }
  [StructLayout(LayoutKind.Sequential)] public struct HARDWAREINPUT {
    public uint uMsg;
    public ushort wParamL,wParamH;
  }
  [StructLayout(LayoutKind.Explicit)] public struct INPUTUNION {
    [FieldOffset(0)] public KEYBDINPUT ki;
    [FieldOffset(0)] public MOUSEINPUT mi;
    [FieldOffset(0)] public HARDWAREINPUT hi;
  }
  [StructLayout(LayoutKind.Sequential)] public struct INPUT {
    public uint type;
    public INPUTUNION u;
  }
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr handle, out uint processId);
  [DllImport("user32.dll")] public static extern uint MapVirtualKey(uint code, uint mapType);
  [DllImport("user32.dll", SetLastError=true)] public static extern uint SendInput(uint count, INPUT[] inputs, int size);

  public static bool GameIsForeground() {
    uint pid;
    GetWindowThreadProcessId(GetForegroundWindow(), out pid);
    if (pid == 0) return false;
    try { return string.Equals(Process.GetProcessById((int)pid).ProcessName, "StarCitizen", StringComparison.OrdinalIgnoreCase); }
    catch { return false; }
  }
  public static void Send(int[] codes, int holdMs) {
    if (!GameIsForeground()) throw new InvalidOperationException("Star Citizen must be the foreground window.");
    for (int i=0;i<codes.Length;i++) Press(codes[i], false);
    Thread.Sleep(holdMs);
    for (int i=codes.Length-1;i>=0;i--) Press(codes[i], true);
  }
  static void Press(int vk, bool up) {
    uint scan = MapVirtualKey((uint)vk, 0);
    if (scan == 0) throw new InvalidOperationException("Unsupported keyboard key.");
    uint flags = 0x8u | (up ? 0x2u : 0u);
    if (vk == 0xa3 || vk == 0xa5 || vk == 0x25 || vk == 0x26 || vk == 0x27 || vk == 0x28 || vk == 0x2d || vk == 0x2e) flags |= 0x1u;
    INPUT input = new INPUT { type=1, u=new INPUTUNION { ki=new KEYBDINPUT { wVk=0, wScan=(ushort)scan, dwFlags=flags } } };
    if (SendInput(1, new INPUT[]{input}, Marshal.SizeOf(typeof(INPUT))) != 1) throw new InvalidOperationException("Windows SendInput refused input.");
  }
}
'@

[SCSmartDeckInput]::Send($keys, $HoldMs)
