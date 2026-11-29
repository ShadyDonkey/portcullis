package httpserver

import (
	"net/http"
	"time"

	"github.com/ShadyDonkey/portcullis/internal/shard"
)

type DiscordInfo struct {
	ShardCount        int
	Intents           int
	MaxConcurrency    int
	SessionStartLimit SessionStartLimit
	ReadAt            time.Time
}

type SessionStartLimit struct {
	Total      int
	Remaining  int
	ResetAfter time.Duration
}

type statsResponse struct {
	Version       string        `json:"version"`
	Channel       string        `json:"channel"`
	Commit        string        `json:"commit"`
	GoVersion     string        `json:"go_version"`
	StartedAt     time.Time     `json:"started_at"`
	UptimeSeconds int64         `json:"uptime_seconds"`
	ShuttingDown  bool          `json:"shutting_down"`
	Discord       discordStats  `json:"discord"`
	ShardsSummary shardsSummary `json:"shards_summary"`
	Shards        []shardStats  `json:"shards"`
	Bridges       []bridgeStats `json:"bridges"`
}

type discordStats struct {
	ShardCount        int               `json:"shard_count"`
	Intents           int               `json:"intents"`
	MaxConcurrency    int               `json:"max_concurrency"`
	SessionStartLimit sessionLimitStats `json:"session_start_limit"`
}

type sessionLimitStats struct {
	Total             int       `json:"total"`
	Remaining         int       `json:"remaining"`
	ResetAfterSeconds int64     `json:"reset_after_seconds"`
	ReadAt            time.Time `json:"read_at"`
}

type shardsSummary struct {
	Expected   int            `json:"expected"`
	Registered int            `json:"registered"`
	Pending    int            `json:"pending"`
	ByStatus   byStatusCounts `json:"by_status"`
}

type byStatusCounts struct {
	Running      int `json:"running"`
	Connecting   int `json:"connecting"`
	Reconnecting int `json:"reconnecting"`
	Failed       int `json:"failed"`
	Stopped      int `json:"stopped"`
}

type shardStats struct {
	ID             int        `json:"id"`
	Status         string     `json:"status"`
	Since          *time.Time `json:"since"`
	Resumable      bool       `json:"resumable"`
	Seq            int64      `json:"seq"`
	HeartbeatRTTMs *float64   `json:"heartbeat_rtt_ms"`
	LastAckAt      *time.Time `json:"last_ack_at"`
	LastEventAt    *time.Time `json:"last_event_at"`
	Reconnects     int64      `json:"reconnects"`
	LastCloseCode  *int       `json:"last_close_code"`
	LastCloseAt    *time.Time `json:"last_close_at"`
}

type bridgeStats struct {
	Name          string `json:"name"`
	QueueDepth    int    `json:"queue_depth"`
	InFlightBytes int64  `json:"in_flight_bytes"`
	Dead          bool   `json:"dead"`
}

func (s *Server) handleStats(w http.ResponseWriter, _ *http.Request) {
	snapshot := s.cfg.Shards.Snapshot()
	bridgeStatuses := s.cfg.Bridges.Statuses()

	byStatus := byStatusCounts{}
	for _, shardStatus := range snapshot {
		switch shardStatus.Status {
		case shard.StatusRunning:
			byStatus.Running++
		case shard.StatusConnecting:
			byStatus.Connecting++
		case shard.StatusReconnecting:
			byStatus.Reconnecting++
		case shard.StatusFailed:
			byStatus.Failed++
		case shard.StatusStopped:
			byStatus.Stopped++
		}
	}

	shards := make([]shardStats, 0, len(snapshot))
	for _, shardStatus := range snapshot {
		shards = append(
			shards, shardStats{
				ID:             shardStatus.ID,
				Status:         shardStatus.Status.String(),
				Since:          optionalTime(shardStatus.Since),
				Resumable:      shardStatus.Resumable,
				Seq:            shardStatus.Seq,
				HeartbeatRTTMs: optionalDurationMs(shardStatus.RTT),
				LastAckAt:      optionalTime(shardStatus.LastAckAt),
				LastEventAt:    optionalTime(shardStatus.LastEventAt),
				Reconnects:     shardStatus.Reconnects,
				LastCloseCode:  optionalInt(shardStatus.LastCloseCode),
				LastCloseAt:    optionalTime(shardStatus.LastCloseAt),
			},
		)
	}

	bridges := make([]bridgeStats, 0, len(bridgeStatuses))
	for _, bridgeStatus := range bridgeStatuses {
		bridges = append(
			bridges, bridgeStats{
				Name:          bridgeStatus.Name,
				QueueDepth:    bridgeStatus.QueueDepth,
				InFlightBytes: bridgeStatus.InFlightBytes,
				Dead:          bridgeStatus.Dead,
			},
		)
	}

	writeJSON(
		w, http.StatusOK,
		statsResponse{
			Version:       s.cfg.Build.Version,
			Channel:       s.cfg.Build.Channel,
			Commit:        s.cfg.Build.Commit,
			GoVersion:     s.cfg.Build.GoVersion,
			StartedAt:     s.cfg.StartedAt.UTC(),
			UptimeSeconds: int64(time.Since(s.cfg.StartedAt) / time.Second),
			ShuttingDown:  s.shuttingDown.Load(),
			Discord: discordStats{
				ShardCount:     s.cfg.Discord.ShardCount,
				Intents:        s.cfg.Discord.Intents,
				MaxConcurrency: s.cfg.Discord.MaxConcurrency,
				SessionStartLimit: sessionLimitStats{
					Total:             s.cfg.Discord.SessionStartLimit.Total,
					Remaining:         s.cfg.Discord.SessionStartLimit.Remaining,
					ResetAfterSeconds: int64(s.cfg.Discord.SessionStartLimit.ResetAfter / time.Second),
					ReadAt:            s.cfg.Discord.ReadAt.UTC(),
				},
			},
			ShardsSummary: shardsSummary{
				Expected:   s.cfg.Discord.ShardCount,
				Registered: len(snapshot),
				Pending:    max(s.cfg.Discord.ShardCount-len(snapshot), 0),
				ByStatus:   byStatus,
			},
			Shards:  shards,
			Bridges: bridges,
		},
	)
}

func optionalTime(t time.Time) *time.Time {
	if t.IsZero() {
		return nil
	}

	t = t.UTC()

	return &t
}

func optionalDurationMs(d time.Duration) *float64 {
	if d == 0 {
		return nil
	}

	ms := float64(d) / float64(time.Millisecond)

	return &ms
}

func optionalInt(v int) *int {
	if v == 0 {
		return nil
	}

	return &v
}
