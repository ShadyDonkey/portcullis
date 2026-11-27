package shard

import (
	"slices"
	"time"

	"github.com/ShadyDonkey/portcullis/internal/metrics"
)

type ShardStatus struct {
	ID            int
	Status        Status
	Since         time.Time
	Resumable     bool
	Seq           int64
	RTT           time.Duration
	LastAckAt     time.Time
	LastEventAt   time.Time
	Reconnects    int64
	LastCloseCode int
	LastCloseAt   time.Time
}

func (m *Manager) Snapshot() []ShardStatus {
	m.mu.Lock()
	defer m.mu.Unlock()

	statuses := make([]ShardStatus, 0, len(m.shards))
	for id, ms := range m.shards {
		status := statusOf(ms)
		shard := ms.shard

		s := ShardStatus{
			ID:            id,
			Status:        status,
			Reconnects:    ms.reconnects.Load(),
			LastCloseCode: int(ms.lastCloseCode.Load()),
			LastCloseAt:   timeFromUnixNano(ms.lastCloseAt.Load()),
		}

		s.Resumable = shard.resumable.Load()
		s.Seq = shard.lastSequence.Load()
		s.RTT = time.Duration(shard.lastRTT.Load())
		s.LastAckAt = timeFromUnixNano(shard.lastAckAt.Load())
		s.LastEventAt = timeFromUnixNano(shard.lastEventAt.Load())

		if status == StatusFailed || status == StatusStopped {
			s.Since = ms.endedAt
		} else {
			s.Since = timeFromUnixNano(shard.stateSince.Load())
		}

		statuses = append(statuses, s)
	}

	slices.SortFunc(statuses, func(a, b ShardStatus) int { return a.ID - b.ID })

	return statuses
}

func (m *Manager) GaugeSummary() metrics.ShardSummary {
	summary := metrics.ShardSummary{
		Expected: int64(m.config.NumShards),
		ByStatus: map[string]int64{
			StatusRunning.String():      0,
			StatusConnecting.String():   0,
			StatusReconnecting.String(): 0,
			StatusFailed.String():       0,
			StatusStopped.String():      0,
		},
		Up:            make(map[int]bool),
		HeartbeatRTT:  make(map[int]float64),
		StateDuration: make(map[int]float64),
		LastEventAge:  make(map[int]float64),
	}

	now := time.Now()

	for _, shardStatus := range m.Snapshot() {
		summary.Registered++
		summary.ByStatus[shardStatus.Status.String()]++
		summary.Up[shardStatus.ID] = shardStatus.Status == StatusRunning

		if shardStatus.RTT > 0 {
			summary.HeartbeatRTT[shardStatus.ID] = shardStatus.RTT.Seconds()
		}

		if !shardStatus.Since.IsZero() {
			summary.StateDuration[shardStatus.ID] = now.Sub(shardStatus.Since).Seconds()
		}

		if !shardStatus.LastEventAt.IsZero() {
			summary.LastEventAge[shardStatus.ID] = now.Sub(shardStatus.LastEventAt).Seconds()
		}
	}

	summary.Pending = max(summary.Expected-summary.Registered, 0)

	return summary
}

func timeFromUnixNano(n int64) time.Time {
	if n == 0 {
		return time.Time{}
	}

	return time.Unix(0, n)
}
