package httpserver

import (
	"context"
	"crypto/sha256"
	"errors"
	"fmt"
	"log/slog"
	"net"
	"net/http"
	"sync/atomic"
	"time"

	"github.com/ShadyDonkey/portcullis/internal/bridge"
	"github.com/ShadyDonkey/portcullis/internal/build"
	"github.com/ShadyDonkey/portcullis/internal/shard"
)

type Config struct {
	Addr             string
	Shards           *shard.Manager
	Bridges          *bridge.Fanout
	AuthHeader       string
	AuthDigest       [sha256.Size]byte
	ZRoutesProtected bool
	StatsEnabled     bool
	StatsProtected   bool
	Build            build.Info
	StartedAt        time.Time
	Discord          DiscordInfo
}

type Server struct {
	cfg          Config
	shuttingDown atomic.Bool
	srv          *http.Server
}

func New(ctx context.Context, cfg Config) (*Server, error) {
	var zeroDigest [sha256.Size]byte
	protectedRoutes := cfg.ZRoutesProtected || (cfg.StatsEnabled && cfg.StatsProtected)

	if protectedRoutes && cfg.AuthDigest == zeroDigest {
		return nil, errors.New("httpserver: auth is enabled but not key is set")
	}

	var lc net.ListenConfig
	listener, err := lc.Listen(ctx, "tcp", cfg.Addr)

	if err != nil {
		return nil, fmt.Errorf("httpserver: failed to listen on %s: %w", cfg.Addr, err)
	}

	s := &Server{
		cfg: cfg,
	}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", s.protect(s.handleHealthz, cfg.ZRoutesProtected))
	mux.HandleFunc("GET /readyz", s.protect(s.handleReadyz, cfg.ZRoutesProtected))

	if cfg.StatsEnabled {
		mux.HandleFunc("GET /stats", s.protect(s.handleStats, cfg.StatsProtected))
	}

	s.srv = &http.Server{
		Handler:           mux,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      10 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	go func() {
		if err := s.srv.Serve(listener); err != nil && !errors.Is(err, http.ErrServerClosed) {
			slog.Error("httpserver: failed to start http server", "err", err)
		}
	}()

	return s, nil
}

func (s *Server) MarkShuttingDown() {
	s.shuttingDown.Store(true)
}

func (s *Server) Shutdown() error {
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()

	if err := s.srv.Shutdown(ctx); err != nil {
		_ = s.srv.Close()
		return fmt.Errorf("httpserver: failed to shutdown: %w", err)
	}

	return nil
}
