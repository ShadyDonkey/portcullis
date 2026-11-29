package main

import (
	"context"
	"crypto/sha256"
	"log/slog"
	"time"

	"github.com/ShadyDonkey/portcullis/internal/bridge"
	"github.com/ShadyDonkey/portcullis/internal/build"
	"github.com/ShadyDonkey/portcullis/internal/config"
	"github.com/ShadyDonkey/portcullis/internal/gateway"
	"github.com/ShadyDonkey/portcullis/internal/httpserver"
	"github.com/ShadyDonkey/portcullis/internal/shard"
	"github.com/ShadyDonkey/portcullis/internal/state"
)

func startHTTPServer(
	ctx context.Context,
	cfg *config.Config,
	store state.Store,
	shards *shard.Manager,
	bridges *bridge.Fanout,
	numShards int,
	intents gateway.Intent,
	gatewayBot gatewayBotResponse,
	gatewayBotAt time.Time,
	startedAt time.Time,
) (*httpserver.Server, error) {
	if !cfg.HTTP.Enabled {
		return nil, nil
	}

	digest := [sha256.Size]byte{}

	if cfg.HTTP.AnyProtected() {
		var err error
		digest, err = httpserver.HashKey(store, cfg.HTTP.Auth.Key.Reveal())

		if err != nil {
			return nil, err
		}
	}

	if !cfg.HTTP.Auth.Enabled {
		slog.Warn("HTTP auth disabled, enabled routes will not require authentication")
	}

	if cfg.HTTP.Stats.Enabled && !cfg.HTTP.StatsProtected() {
		slog.Error("/stats is being served without authentication")
	}

	server, err := httpserver.New(
		ctx,
		httpserver.Config{
			Addr:             cfg.HTTP.Listen,
			Shards:           shards,
			Bridges:          bridges,
			AuthHeader:       cfg.HTTP.Auth.Header,
			AuthDigest:       digest,
			ZRoutesProtected: cfg.HTTP.ZRoutesProtected(),
			StatsEnabled:     cfg.HTTP.Stats.Enabled,
			StatsProtected:   cfg.HTTP.StatsProtected(),
			Build:            build.Get(),
			StartedAt:        startedAt,
			Discord: httpserver.DiscordInfo{
				ShardCount:     numShards,
				Intents:        int(intents),
				MaxConcurrency: gatewayBot.SessionStartLimit.MaxConcurrency,
				SessionStartLimit: httpserver.SessionStartLimit{
					Total:      gatewayBot.SessionStartLimit.Total,
					Remaining:  gatewayBot.SessionStartLimit.Remaining,
					ResetAfter: time.Duration(gatewayBot.SessionStartLimit.ResetAfter) * time.Millisecond,
				},
				ReadAt: gatewayBotAt,
			},
		},
	)
	if err != nil {
		return nil, err
	}

	return server, nil
}
