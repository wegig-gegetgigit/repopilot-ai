// Portable Lintas Jawa edition. Serve the bundled, read-only game on loopback.
package main

import (
	"archive/zip"
	"bytes"
	_ "embed"
	"fmt"
	"log"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path"
	"runtime"
	"time"
)

//go:embed web.zip
var data []byte

func main() {
	archive, err := zip.NewReader(bytes.NewReader(data), int64(len(data)))
	if err != nil {
		log.Fatal(err)
	}
	addr, err := net.Listen("tcp4", "127.0.0.1:37921")
	if err != nil {
		addr, err = net.Listen("tcp4", "127.0.0.1:0")
	}
	if err != nil {
		log.Fatal(err)
	}
	host := addr.Addr().String()
	url := "http://" + host + "/"
	files := http.FileServer(http.FS(archive))
	handler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Host != host || (r.Method != "GET" && r.Method != "HEAD") {
			http.Error(w, "Forbidden", 403)
			return
		}
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Cross-Origin-Resource-Policy", "same-origin")
		w.Header().Set("Cache-Control", "no-cache")
		// Some Windows installations have no MIME entry for modules.
		if typ := map[string]string{
			"": "text/html; charset=utf-8", ".html": "text/html; charset=utf-8",
			".js": "text/javascript", ".css": "text/css", ".json": "application/json",
			".webp": "image/webp", ".svg": "image/svg+xml", ".bin": "application/octet-stream",
			".txt": "text/plain; charset=utf-8",
		}[path.Ext(r.URL.Path)]; typ != "" {
			w.Header().Set("Content-Type", typ)
		}
		files.ServeHTTP(w, r)
	})
	server := &http.Server{Handler: handler, ReadHeaderTimeout: 5 * time.Second}
	fmt.Printf("\n  LINTAS JAWA   /   MAGELANG - JOGJA\n\n  Buka %s di Chrome atau Edge.\n  Tekan J untuk aktivitas, M untuk peta, Esc untuk pengaturan.\n  Tutup jendela ini setelah bermain.\n\n", url)
	if runtime.GOOS == "windows" && len(os.Args) == 1 {
		if err := exec.Command("explorer.exe", url).Start(); err != nil {
			fmt.Println("  Buka tautan di atas secara manual.")
		}
	}
	log.Fatal(server.Serve(addr))
}
