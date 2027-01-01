/* Thistle Maps on Linux and FreeBSD: the same pages as on the web, kept with the app and shown with WebKitGTK. (MIT)
   cc linux/main.c -o thistle-maps $(pkg-config --cflags --libs webkit2gtk-4.1) */
#include <stdlib.h>
#include <string.h>
#include <webkit2/webkit2.h>
#ifndef VERSION
#define VERSION "0"
#endif
#define HOME "thistlemaps://app/"

static GtkWidget *win;
static WebKitWebView *web;
static char *root, *waiting;
static gboolean ready;

/* Where the pages are: beside the program, or where the packages put them. */
static char *find_root(void) {
  char *exe = g_file_read_link("/proc/self/exe", NULL), *dir = exe ? g_path_get_dirname(exe) : g_strdup("."), *out = NULL;
  const char *try[] = {g_getenv("THISTLE_MAPS_WEB"), "web", "../share/thistle-maps/web", "/usr/share/thistle-maps/web", "/usr/local/share/thistle-maps/web"};
  for (guint i = 0; i < G_N_ELEMENTS(try) && !out; i++) {
    if (!try[i]) continue;
    char *p = g_path_is_absolute(try[i]) ? g_strdup(try[i]) : g_build_filename(dir, try[i], NULL), *f = g_build_filename(p, "index.html", NULL);
    if (g_file_test(f, G_FILE_TEST_EXISTS)) out = g_canonicalize_filename(p, NULL);
    g_free(p); g_free(f);
  }
  g_free(exe); g_free(dir);
  return out;
}

static const char *type_of(const char *p) {
  const char *e = strrchr(p, '.');
  if (!e) return "application/octet-stream";
  if (!strcmp(e, ".html")) return "text/html";
  if (!strcmp(e, ".js") || !strcmp(e, ".mjs")) return "text/javascript";
  if (!strcmp(e, ".css")) return "text/css";
  if (!strcmp(e, ".svg")) return "image/svg+xml";
  if (!strcmp(e, ".png")) return "image/png";
  return "application/octet-stream";
}

static void serve(WebKitURISchemeRequest *r, gpointer d) {
  const char *p = webkit_uri_scheme_request_get_path(r);
  char *rel = g_strdup(!p || !*p || !strcmp(p, "/") ? "index.html" : p + 1), *f = g_canonicalize_filename(rel, root), *pre = g_strconcat(root, "/", NULL), *b = NULL;
  gsize n = 0;
  if (g_str_has_prefix(f, pre) && g_file_get_contents(f, &b, &n, NULL)) {
    GInputStream *s = g_memory_input_stream_new_from_data(b, n, g_free);
    WebKitURISchemeResponse *a = webkit_uri_scheme_response_new(s, n);
    webkit_uri_scheme_response_set_content_type(a, type_of(f));
    SoupMessageHeaders *h = soup_message_headers_new(SOUP_MESSAGE_HEADERS_RESPONSE);
    soup_message_headers_append(h, "Access-Control-Allow-Origin", "*");
    webkit_uri_scheme_response_set_http_headers(a, h);
    webkit_uri_scheme_request_finish_with_response(r, a);
    g_object_unref(a); g_object_unref(s);
  } else {
    GError *e = g_error_new_literal(G_IO_ERROR, G_IO_ERROR_NOT_FOUND, "Not found");
    webkit_uri_scheme_request_finish_error(r, e);
    g_error_free(e);
  }
  g_free(rel); g_free(f); g_free(pre);
}

static void leave(const char *u) { if (g_str_has_prefix(u, "https:") || g_str_has_prefix(u, "http:") || g_str_has_prefix(u, "tel:")) gtk_show_uri_on_window(GTK_WINDOW(win), u, GDK_CURRENT_TIME, NULL); }

static gboolean decide(WebKitWebView *v, WebKitPolicyDecision *d, WebKitPolicyDecisionType t, gpointer x) {
  if (t == WEBKIT_POLICY_DECISION_TYPE_RESPONSE) return FALSE;
  const char *u = webkit_uri_request_get_uri(webkit_navigation_action_get_request(webkit_navigation_policy_decision_get_navigation_action(WEBKIT_NAVIGATION_POLICY_DECISION(d))));
  if (t == WEBKIT_POLICY_DECISION_TYPE_NAVIGATION_ACTION && (g_str_has_prefix(u, HOME) || g_str_has_prefix(u, "blob:") || g_str_has_prefix(u, "about:"))) return FALSE;
  leave(u);
  webkit_policy_decision_ignore(d);
  return TRUE;
}

static gboolean permit(WebKitWebView *v, WebKitPermissionRequest *r, gpointer x) {
  if (WEBKIT_IS_GEOLOCATION_PERMISSION_REQUEST(r)) webkit_permission_request_allow(r); /* the system's own location setting still decides */
  else webkit_permission_request_deny(r);
  return TRUE;
}

static void hear(const char *o) { char *s = g_strdup_printf("globalThis.ThistleShell && ThistleShell.hear(%s); undefined", o); webkit_web_view_evaluate_javascript(web, s, -1, NULL, NULL, NULL, NULL, NULL); g_free(s); }
static void place(const char *link) {
  if (!ready) { g_free(waiting); waiting = g_strdup(link); return; }
  JSCContext *c = jsc_context_new();
  JSCValue *s = jsc_value_new_string(c, link);
  char *q = jsc_value_to_json(s, 0), *o = g_strdup_printf("{op:'open',link:%s}", q);
  hear(o);
  g_free(q); g_free(o); g_object_unref(s); g_object_unref(c);
}

static void said(WebKitUserContentManager *m, WebKitJavascriptResult *r, gpointer x) {
  char *t = jsc_value_to_string(webkit_javascript_result_get_js_value(r));
  JSCContext *c = jsc_context_new();
  JSCValue *o = jsc_value_new_from_json(c, t), *p = o && jsc_value_is_object(o) ? jsc_value_object_get_property(o, "op") : NULL;
  char *op = p ? jsc_value_to_string(p) : g_strdup("");
  if (!strcmp(op, "ready")) {
    ready = TRUE;
    if (waiting) { char *w = waiting; waiting = NULL; place(w); g_free(w); }
    if (g_getenv("THISTLE_MAPS_CHECK")) hear("{op:'check'}");
  } else if (!strcmp(op, "check")) {
    JSCValue *k = jsc_value_object_get_property(o, "text");
    char *s = jsc_value_to_string(k);
    g_print("CHECK %s\n", s);
    g_free(s); g_object_unref(k);
    g_application_quit(g_application_get_default());
  } else if (!strcmp(op, "theme")) {
    JSCValue *k = jsc_value_object_get_property(o, "dark");
    g_object_set(gtk_settings_get_default(), "gtk-application-prefer-dark-theme", jsc_value_to_boolean(k), NULL);
    g_object_unref(k);
  }
  g_free(op); g_free(t);
  if (p) g_object_unref(p);
  if (o) g_object_unref(o);
  g_object_unref(c);
}

static gboolean where_to(WebKitDownload *d, char *name, gpointer x) {
  const char *dir = g_get_user_special_dir(G_USER_DIRECTORY_DOWNLOAD);
  char *n = g_path_get_basename(name), *p = g_build_filename(dir ? dir : g_get_home_dir(), n, NULL);
  for (int i = 2; g_file_test(p, G_FILE_TEST_EXISTS); i++) { char *m = g_strdup_printf("%d %s", i, n); g_free(p); p = g_build_filename(dir ? dir : g_get_home_dir(), m, NULL); g_free(m); }
#if WEBKIT_CHECK_VERSION(2, 40, 0)
  webkit_download_set_destination(d, p);
#else
  char *u = g_filename_to_uri(p, NULL, NULL); webkit_download_set_destination(d, u); g_free(u);
#endif
  g_free(n); g_free(p);
  return TRUE;
}
static void saving(WebKitWebContext *c, WebKitDownload *d, gpointer x) { g_signal_connect(d, "decide-destination", G_CALLBACK(where_to), NULL); }

static gboolean key(GtkWidget *w, GdkEventKey *e, gpointer x) {
  guint m = e->state & gtk_accelerator_get_default_mod_mask();
  if ((e->keyval == GDK_KEY_q || e->keyval == GDK_KEY_w) && m == GDK_CONTROL_MASK) { gtk_widget_destroy(win); return TRUE; }
  if (e->keyval == GDK_KEY_f && m == GDK_CONTROL_MASK) { hear("{op:'find'}"); return TRUE; }
  if (e->keyval == GDK_KEY_F11) { if (gdk_window_get_state(gtk_widget_get_window(win)) & GDK_WINDOW_STATE_FULLSCREEN) gtk_window_unfullscreen(GTK_WINDOW(win)); else gtk_window_fullscreen(GTK_WINDOW(win)); return TRUE; }
  return FALSE;
}

static void start(GApplication *a, gpointer x) {
  if (win) { gtk_window_present(GTK_WINDOW(win)); return; }
  root = find_root();
  if (!root) { g_printerr("Thistle Maps can't find its pages. Keep the web folder beside the program.\n"); exit(1); }
  char *data = g_build_filename(g_get_user_data_dir(), "thistle-maps", NULL), *cache = g_build_filename(g_get_user_cache_dir(), "thistle-maps", NULL);
  WebKitWebsiteDataManager *dm = webkit_website_data_manager_new("base-data-directory", data, "base-cache-directory", cache, NULL);
  WebKitWebContext *c = webkit_web_context_new_with_website_data_manager(dm);
  g_free(data); g_free(cache);
  webkit_web_context_register_uri_scheme(c, "thistlemaps", serve, NULL, NULL);
  WebKitSecurityManager *s = webkit_web_context_get_security_manager(c);
  webkit_security_manager_register_uri_scheme_as_secure(s, "thistlemaps");
  webkit_security_manager_register_uri_scheme_as_cors_enabled(s, "thistlemaps");
  g_signal_connect(c, "download-started", G_CALLBACK(saving), NULL);
  WebKitUserContentManager *m = webkit_user_content_manager_new();
  g_signal_connect(m, "script-message-received::shell", G_CALLBACK(said), NULL);
  webkit_user_content_manager_register_script_message_handler(m, "shell");
  web = WEBKIT_WEB_VIEW(g_object_new(WEBKIT_TYPE_WEB_VIEW, "web-context", c, "user-content-manager", m, NULL));
  WebKitSettings *o = webkit_web_view_get_settings(web);
  char *ua = g_strconcat(webkit_settings_get_user_agent(o), " ThistleMaps/" VERSION " (linux; +https://github.com/Edx-X11/Thistle-Maps)", NULL);
  g_object_set(o, "user-agent", ua, "enable-webgl", TRUE, "enable-developer-extras", FALSE, "hardware-acceleration-policy", WEBKIT_HARDWARE_ACCELERATION_POLICY_ALWAYS, "enable-write-console-messages-to-stdout", g_getenv("THISTLE_MAPS_CHECK") != NULL, NULL);
  g_free(ua);
  GdkRGBA bg = {.086, .047, .071, 1};
  webkit_web_view_set_background_color(web, &bg);
  g_signal_connect(web, "decide-policy", G_CALLBACK(decide), NULL);
  g_signal_connect(web, "permission-request", G_CALLBACK(permit), NULL);
  win = gtk_application_window_new(GTK_APPLICATION(a));
  gtk_window_set_title(GTK_WINDOW(win), "Thistle Maps");
  gtk_window_set_default_size(GTK_WINDOW(win), 1240, 800);
  gtk_window_set_icon_name(GTK_WINDOW(win), "thistle-maps");
  g_signal_connect(win, "key-press-event", G_CALLBACK(key), NULL);
  g_signal_connect(win, "destroy", G_CALLBACK(gtk_widget_destroyed), &win);
  gtk_container_add(GTK_CONTAINER(win), GTK_WIDGET(web));
  gtk_widget_show_all(win);
  webkit_web_view_load_uri(web, HOME);
}
static void open_links(GApplication *a, GFile **f, int n, const char *hint, gpointer x) { start(a, x); for (int i = 0; i < n; i++) { char *u = g_file_get_uri(f[i]); if (g_str_has_prefix(u, "geo:")) place(u); g_free(u); } }

int main(int argc, char **argv) {
  if (argc > 1 && !strcmp(argv[1], "--version")) { puts("Thistle Maps " VERSION); return 0; }
  g_set_prgname("xyz.etworks.thistle.maps");
  GtkApplication *a = gtk_application_new("xyz.etworks.thistle.maps", G_APPLICATION_HANDLES_OPEN);
  g_signal_connect(a, "activate", G_CALLBACK(start), NULL);
  g_signal_connect(a, "open", G_CALLBACK(open_links), NULL);
  return g_application_run(G_APPLICATION(a), argc, argv);
}
