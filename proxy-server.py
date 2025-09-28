#!/usr/bin/env python3
"""
Enhanced HTTP server with CORS proxy for Binance API.
This server acts as a proxy to bypass CORS restrictions.
"""

import http.server
import socketserver
import urllib.request
import urllib.parse
import json
import os
import sys
from urllib.parse import urlparse, parse_qs

PORT = 8080

class ProxyHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        # Handle proxy requests to Binance API
        if self.path.startswith('/api/binance/'):
            self.handle_binance_proxy()
        else:
            # Serve static files normally
            super().do_GET()
    
    def handle_binance_proxy(self):
        try:
            # Extract the API path and parameters
            path_parts = self.path.split('/api/binance/', 1)
            if len(path_parts) < 2:
                self.send_error(400, "Invalid proxy path")
                return
            
            # Build Binance API URL
            binance_url = f"https://api.binance.com/api/v3/{path_parts[1]}"
            
            print(f"Proxying request to: {binance_url}")
            
            # Make request to Binance API
            response = urllib.request.urlopen(binance_url)
            data = response.read()
            
            # Send response back to client
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
            self.send_header('Access-Control-Allow-Headers', 'Content-Type')
            self.end_headers()
            
            self.wfile.write(data)
            
        except Exception as e:
            print(f"Proxy error: {e}")
            self.send_error(500, f"Proxy error: {str(e)}")
    
    def end_headers(self):
        # Add CORS headers to all responses
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()
    
    def do_OPTIONS(self):
        # Handle preflight requests
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

def main():
    # Change to the directory containing this script
    script_dir = os.path.dirname(os.path.abspath(__file__))
    os.chdir(script_dir)
    
    # Check if index.html exists
    if not os.path.exists('index.html'):
        print("Error: index.html not found in current directory!")
        print(f"Current directory: {script_dir}")
        sys.exit(1)
    
    try:
        with socketserver.TCPServer(("", PORT), ProxyHTTPRequestHandler) as httpd:
            print(f"🚀 Enhanced server starting at http://localhost:{PORT}")
            print(f"📁 Serving files from: {script_dir}")
            print(f"🔄 CORS proxy available at: /api/binance/")
            print(f"📊 Example: http://localhost:{PORT}/api/binance/klines?symbol=BTCUSDT&interval=1h&limit=10")
            print("\n🎯 This server bypasses CORS restrictions for real Binance data!")
            print("Press Ctrl+C to stop the server")
            
            httpd.serve_forever()
            
    except KeyboardInterrupt:
        print("\n🛑 Server stopped by user")
    except OSError as e:
        if e.errno == 48:  # Address already in use
            print(f"❌ Error: Port {PORT} is already in use!")
            print("Try using a different port or stop the other server")
        else:
            print(f"❌ Error starting server: {e}")

if __name__ == "__main__":
    main()