import http.server
class H(http.server.SimpleHTTPRequestHandler):
  def end_headers(s):
    s.send_header('Access-Control-Allow-Origin','*')
    s.send_header('Content-Security-Policy',"sandbox allow-scripts; default-src 'none'; script-src 'self' 'unsafe-inline' http://localhost:8124; style-src 'self' 'unsafe-inline' http://localhost:8124 https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src data: blob: http://localhost:8124; media-src http://localhost:8124; connect-src http://localhost:8124")
    super().end_headers()
  def log_message(s,*a):
    if a[1] not in('200','304'):print(a)
http.server.ThreadingHTTPServer(('',8124),H).serve_forever()
