import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const exec=promisify(execFile);
/** Windows implementation minimizes non-allow-listed foreground windows and restores only windows it minimized. */
export class FocusController {
  constructor(run=exec){this.run=run;this.focused=false;this.minimized=[];}
  async enterFocus(allowList=[]){
    if(this.focused) return this.getState();
    if(process.platform==='win32'){
      // Match visible titles, so keep every installed browser, this agent's actual title,
      // and Windows shell/control surfaces out of the minimize set.
      const names=['chrome','msedge','firefox','brave','focus mode agent','focus-mode-agent','windows shell experience host','windows input experience','settings','realtek audio console',...allowList].map(x=>x.toLowerCase());
      // Explicitly user-triggered. Returns window handles so exitFocus can restore exactly those windows.
      const script=`Add-Type @'\nusing System; using System.Collections.Generic; using System.Runtime.InteropServices; public class Win { [DllImport("user32.dll")] public static extern bool EnumWindows(Func<IntPtr,IntPtr,bool> cb,IntPtr p); [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h); [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr h,System.Text.StringBuilder s,int n); [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h,int n); }\n'@; $keep='${names.join('|').replace(/'/g,"''")}'; $ids=@(); [Win]::EnumWindows({param($h,$l) $s=New-Object Text.StringBuilder 260;[void][Win]::GetWindowText($h,$s,260);$t=$s.ToString().ToLower();if([Win]::IsWindowVisible($h) -and $t.Length -gt 0 -and $t -notmatch $keep){[Win]::ShowWindow($h,6)|Out-Null;$ids += $h.ToInt64()};return $true},[IntPtr]::Zero)|Out-Null; $ids -join ','`;
      const {stdout}=await this.run('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,maxBuffer:1024*1024});this.minimized=stdout.trim()?stdout.trim().split(',').filter(Boolean):[];
    }
    this.focused=true; return this.getState();
  }
  async exitFocus(){
    if(process.platform==='win32'&&this.minimized.length){const script=`Add-Type @'\nusing System; using System.Runtime.InteropServices; public class Win { [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h,int n); }\n'@; '${this.minimized.join(',')}'.Split(',') | ForEach-Object { if($_){[Win]::ShowWindow([IntPtr]::new([Int64]$_),9)|Out-Null} }`; await this.run('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true}).catch(()=>{});}
    this.minimized=[];this.focused=false;return this.getState();
  }
  getState(){return {state:this.focused?'FOCUSING':'IDLE',focused:this.focused,platform:process.platform};}
}
