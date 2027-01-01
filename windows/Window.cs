// Thistle Maps on Windows: the same pages as on the web, kept in a folder beside the program and shown with WebView2.
// Built with the compiler that comes with Windows, so this keeps to C# 5.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Pipes;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("Thistle Maps")]
[assembly: AssemblyProduct("Thistle Maps")]
[assembly: AssemblyCompany("E_DX")]
[assembly: AssemblyCopyright("Made by Maddie/Matta (E_DX). MIT licence.")]

static class Program {
    [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr c);
    const string Pipe = "ThistleMaps";
    [STAThread] static void Main(string[] args) {
        try { SetProcessDpiAwarenessContext(new IntPtr(-4)); } catch (EntryPointNotFoundException) { }
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        string link = args.Length > 0 && args[0].StartsWith("geo:", StringComparison.OrdinalIgnoreCase) ? args[0] : "";
        bool first;
        using (var one = new Mutex(true, "Local\\ThistleMaps-" + Environment.UserName, out first)) {
            if (!first) { // it's open already: hand the place over and let that window come forward
                try { using (var p = new NamedPipeClientStream(".", Pipe + Environment.UserName, PipeDirection.Out)) { p.Connect(3000); using (var w = new StreamWriter(p)) w.WriteLine(link); } } catch (Exception) { }
                return;
            }
            try { CoreWebView2Environment.GetAvailableBrowserVersionString(); }
            catch (Exception) {
                if (MessageBox.Show("Thistle Maps draws with Microsoft's WebView2, which this PC doesn't have. Get it from Microsoft?", "Thistle Maps", MessageBoxButtons.YesNo) == DialogResult.Yes) MapWindow.Out("https://developer.microsoft.com/microsoft-edge/webview2/consumer/");
                return;
            }
            var f = new MapWindow(link);
            new Thread(delegate() {
                while (true) try {
                    using (var p = new NamedPipeServerStream(Pipe + Environment.UserName, PipeDirection.In, 1)) {
                        p.WaitForConnection();
                        string s; using (var r = new StreamReader(p)) s = r.ReadLine() ?? "";
                        if (f.IsHandleCreated) f.BeginInvoke(new Action(delegate { f.Forward(); if (s.StartsWith("geo:", StringComparison.OrdinalIgnoreCase)) f.Place(s); }));
                    }
                } catch (Exception) { Thread.Sleep(500); }
            }) { IsBackground = true }.Start();
            Application.Run(f);
        }
    }
}

sealed class MapWindow : Form {
    const string Home = "https://maps.thistle.example/"; // never leaves this PC: everything under it comes from the web folder
    readonly WebView2 web = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.FromArgb(22, 12, 18) };
    readonly JavaScriptSerializer json = new JavaScriptSerializer();
    string waiting;
    bool ready;

    static readonly Dictionary<string, string> Types = new Dictionary<string, string> { { ".html", "text/html" }, { ".js", "text/javascript" }, { ".mjs", "text/javascript" }, { ".css", "text/css" }, { ".svg", "image/svg+xml" }, { ".png", "image/png" } };
    static readonly string check = Environment.GetEnvironmentVariable("THISTLE_MAPS_CHECK"); // the tests: what happened goes in this file
    static void Note(string s) { if (check != null) File.AppendAllText(check, s + "\n"); }

    public MapWindow(string link) {
        waiting = link;
        Text = "Thistle Maps";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor = Color.FromArgb(22, 12, 18);
        AutoScaleMode = AutoScaleMode.Dpi;
        ClientSize = new Size(1240, 800);
        MinimumSize = new Size(380, 500);
        StartPosition = FormStartPosition.CenterScreen;
        Controls.Add(web);
        Load += async delegate { await Open(); };
    }

    async Task Open() {
        string v = Assembly.GetExecutingAssembly().GetName().Version.ToString(3);
        CoreWebView2Environment env;
        try {
            env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Thistle Maps"), null);
            await web.EnsureCoreWebView2Async(env);
        } catch (Exception e) { Note(e.ToString()); MessageBox.Show(this, e.Message, "Thistle Maps couldn't open its window"); Close(); return; }
        CoreWebView2 c = web.CoreWebView2;
        string root = Path.Combine(Path.GetDirectoryName(Application.ExecutablePath), "web") + "\\";
        c.AddWebResourceRequestedFilter(Home + "*", CoreWebView2WebResourceContext.All);
        c.WebResourceRequested += delegate(object o, CoreWebView2WebResourceRequestedEventArgs e) { // the page's own files, handed over from the folder
            string path = Uri.UnescapeDataString(new Uri(e.Request.Uri).AbsolutePath).TrimStart('/'), f = Path.GetFullPath(Path.Combine(root, path == "" ? "index.html" : path)), kind;
            bool have = f.StartsWith(root, StringComparison.OrdinalIgnoreCase) && File.Exists(f);
            if (!Types.TryGetValue(Path.GetExtension(f).ToLowerInvariant(), out kind)) kind = "application/octet-stream";
            e.Response = env.CreateWebResourceResponse(have ? new MemoryStream(File.ReadAllBytes(f)) : null, have ? 200 : 404, have ? "OK" : "Not Found", "Content-Type: " + kind + "\r\nCache-Control: no-cache\r\nAccess-Control-Allow-Origin: *");
        };
        c.Settings.UserAgent += " ThistleMaps/" + v + " (windows) +https://github.com/Edx-X11/Thistle-Maps";
        c.Settings.AreDevToolsEnabled = false;
        c.Settings.IsStatusBarEnabled = false;
        c.Settings.IsPasswordAutosaveEnabled = false;
        c.Settings.IsGeneralAutofillEnabled = false;
        c.NewWindowRequested += delegate(object o, CoreWebView2NewWindowRequestedEventArgs e) { e.Handled = true; Out(e.Uri); };
        c.NavigationStarting += delegate(object o, CoreWebView2NavigationStartingEventArgs e) { if (!e.Uri.StartsWith(Home) && !e.Uri.StartsWith("about:")) { e.Cancel = true; Out(e.Uri); } };
        c.PermissionRequested += delegate(object o, CoreWebView2PermissionRequestedEventArgs e) { // Windows' own location setting still decides
            bool mine = e.Uri.StartsWith(Home) && (e.PermissionKind == CoreWebView2PermissionKind.Geolocation || e.PermissionKind == CoreWebView2PermissionKind.ClipboardRead);
            e.State = mine ? CoreWebView2PermissionState.Allow : CoreWebView2PermissionState.Deny;
        };
        c.WebMessageReceived += delegate(object o, CoreWebView2WebMessageReceivedEventArgs e) { if (e.Source.StartsWith(Home)) Said(json.Deserialize<Dictionary<string, object>>(e.TryGetWebMessageAsString())); };
        c.NavigationCompleted += delegate(object o, CoreWebView2NavigationCompletedEventArgs e) { Note("The page loaded: " + e.IsSuccess + " " + e.WebErrorStatus + " " + c.Settings.UserAgent); };
        c.ProcessFailed += delegate(object o, CoreWebView2ProcessFailedEventArgs e) { Note("Stopped: " + e.ProcessFailedKind); };
        Note("WebView2 " + env.BrowserVersionString);
        c.Navigate(Home);
    }

    public static void Out(string u) { if (u.StartsWith("https:") || u.StartsWith("http:") || u.StartsWith("tel:")) try { Process.Start(new ProcessStartInfo(u) { UseShellExecute = true }); } catch (Exception) { } }
    void Hear(Dictionary<string, object> o) { if (web.CoreWebView2 != null) web.CoreWebView2.ExecuteScriptAsync("globalThis.ThistleShell && ThistleShell.hear(" + json.Serialize(o) + ")"); }
    public void Place(string link) { if (ready) Hear(new Dictionary<string, object> { { "op", "open" }, { "link", link } }); else waiting = link; }

    void Said(Dictionary<string, object> m) {
        switch (m["op"] as string) {
            case "ready":
                ready = true;
                if (!string.IsNullOrEmpty(waiting)) Place(waiting);
                waiting = "";
                if (check != null) { Note("The page is ready"); Hear(new Dictionary<string, object> { { "op", "check" } }); }
                break;
            case "check": Note("CHECK " + m["text"]); Close(); break;
            case "theme":
                BackColor = ColorTranslator.FromHtml((string)m["bg"]);
                int dark = (bool)m["dark"] ? 1 : 0;
                DwmSetWindowAttribute(Handle, 20, ref dark, 4);
                break;
        }
    }
    [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr w, int what, ref int v, int size);
    public void Forward() { if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal; Show(); Activate(); }
}
