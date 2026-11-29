package httpserver

import (
	"encoding/json/v2"
	"net/http"

	"github.com/ShadyDonkey/portcullis/internal/shard"
)

type healthzBody struct {
	Status string `json:"status"`
}

type readyzBody struct {
	Ready       bool        `json:"ready"`
	Shards      shardCounts `json:"shards"`
	DeadBridges []string    `json:"dead_bridges"`
}

type shardCounts struct {
	Expected   int `json:"expected"`
	Registered int `json:"registered"`
	Running    int `json:"running"`
}

func (s *Server) handleHealthz(w http.ResponseWriter, _ *http.Request) {
	writeJSON(
		w, http.StatusOK, healthzBody{
			Status: "ok",
		},
	)
}

func (s *Server) handleReadyz(w http.ResponseWriter, _ *http.Request) {
	statuses := s.cfg.Shards.Statuses()
	running := 0

	for _, status := range statuses {
		if status == shard.StatusRunning {
			running++
		}
	}

	deadBridges := []string{}
	for _, status := range s.cfg.Bridges.Statuses() {
		if status.Dead {
			deadBridges = append(deadBridges, status.Name)
		}
	}

	ready := !s.shuttingDown.Load() &&
		len(statuses) == s.cfg.Discord.ShardCount &&
		running == len(statuses) &&
		len(deadBridges) == 0

	status := http.StatusServiceUnavailable

	if ready {
		status = http.StatusOK
	}

	writeJSON(
		w,
		status,
		readyzBody{
			Ready: ready,
			Shards: shardCounts{
				Expected:   s.cfg.Discord.ShardCount,
				Registered: len(statuses),
				Running:    running,
			},
			DeadBridges: deadBridges,
		},
	)
}

func writeJSON(w http.ResponseWriter, status int, body any) {
	data, err := json.Marshal(body)

	if err != nil {
		http.Error(w, "response marshaling error", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_, _ = w.Write(data)
}
