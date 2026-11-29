package metrics

import (
	"context"
	"fmt"

	"go.opentelemetry.io/otel/attribute"
	otelmetric "go.opentelemetry.io/otel/metric"
)

var frameSizeBuckets = []float64{
	512,
	1 << 10, 4 << 10, 16 << 10, 64 << 10, 256 << 10,
	1 << 20, 4 << 20, 16 << 20, 64 << 20, 128 << 20,
}

var dispatchDurationBuckets = []float64{0.001, 0.002, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5}

var ackDurationBuckets = []float64{0.001, 0.002, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2, 5}

var (
	eventsConsumed      otelmetric.Int64Counter
	bridgeConsumed      otelmetric.Int64Counter
	eventsPublished     otelmetric.Int64Counter
	shardDrops          otelmetric.Int64Counter
	bridgeDrops         otelmetric.Int64Counter
	invariantViolations otelmetric.Int64Counter
	shardReconnects     otelmetric.Int64Counter
	natsReconnects      otelmetric.Int64Counter
	payloadBytes        otelmetric.Int64Histogram
	dispatchDuration    otelmetric.Float64Histogram
	ackDuration         otelmetric.Float64Histogram
)

func Setup(m otelmetric.Meter) error {
	var err error

	if eventsConsumed, err = m.Int64Counter("portcullis.shard.events_consumed"); err != nil {
		return fmt.Errorf("create shard.events_consumed metric: %w", err)
	}

	if bridgeConsumed, err = m.Int64Counter("portcullis.bridge.events_consumed"); err != nil {
		return fmt.Errorf("create bridge.events_consumed metric: %w", err)
	}

	if eventsPublished, err = m.Int64Counter("portcullis.bridge.events_published"); err != nil {
		return fmt.Errorf("create bridge.events_published metric: %w", err)
	}

	if shardDrops, err = m.Int64Counter("portcullis.shard.dropped_events"); err != nil {
		return fmt.Errorf("create shard.dropped_events metric: %w", err)
	}

	if bridgeDrops, err = m.Int64Counter("portcullis.bridge.dropped_events"); err != nil {
		return fmt.Errorf("create bridge.dropped_events metric: %w", err)
	}

	if invariantViolations, err = m.Int64Counter("portcullis.bridge.invariant_violations"); err != nil {
		return fmt.Errorf("create bridge.invariant_violations metric: %w", err)
	}

	if shardReconnects, err = m.Int64Counter("portcullis.shard.reconnects"); err != nil {
		return fmt.Errorf("create shard.reconnects metric: %w", err)
	}

	if natsReconnects, err = m.Int64Counter("portcullis.nats.reconnects"); err != nil {
		return fmt.Errorf("create nats.reconnects metric: %w", err)
	}

	if payloadBytes, err = m.Int64Histogram(
		"portcullis.bridge.payload_bytes",
		otelmetric.WithUnit("By"),
		otelmetric.WithExplicitBucketBoundaries(frameSizeBuckets...),
	); err != nil {
		return fmt.Errorf("create bridge.payload_bytes metric: %w", err)
	}

	if dispatchDuration, err = m.Float64Histogram(
		"portcullis.shard.dispatch_duration",
		otelmetric.WithUnit("s"),
		otelmetric.WithExplicitBucketBoundaries(dispatchDurationBuckets...),
	); err != nil {
		return fmt.Errorf("create shard.dispatch_duration metric: %w", err)
	}

	if ackDuration, err = m.Float64Histogram(
		"portcullis.bridge.ack_duration",
		otelmetric.WithUnit("s"),
		otelmetric.WithExplicitBucketBoundaries(ackDurationBuckets...),
	); err != nil {
		return fmt.Errorf("create bridge.ack_duration metric: %w", err)
	}

	return nil
}

type ShardSummary struct {
	Expected      int64
	Registered    int64
	Pending       int64
	ByStatus      map[string]int64
	Up            map[int]bool
	HeartbeatRTT  map[int]float64
	StateDuration map[int]float64
	LastEventAge  map[int]float64
}

type BridgeSummary struct {
	QueueDepth    map[string]int64
	InFlightBytes map[string]int64
}

type Sources struct {
	Shards  func() ShardSummary
	Bridges func() BridgeSummary
}

func RegisterGauges(m otelmetric.Meter, sources Sources) error {
	up, err := m.Int64ObservableGauge(
		"portcullis.shard.up",
		otelmetric.WithDescription("1 when the shard is running, 0 otherwise"),
	)
	if err != nil {
		return fmt.Errorf("create shard.up metric: %w", err)
	}

	byStatus, err := m.Int64ObservableGauge(
		"portcullis.shard.by_status",
		otelmetric.WithUnit("{shards}"),
		otelmetric.WithDescription("registered shards by gateway status"),
	)
	if err != nil {
		return fmt.Errorf("create shard.by_status metric: %w", err)
	}

	expected, err := m.Int64ObservableGauge(
		"portcullis.shard.expected",
		otelmetric.WithUnit("{shards}"),
		otelmetric.WithDescription("shard count configured at startup"),
	)
	if err != nil {
		return fmt.Errorf("create shard.expected metric: %w", err)
	}

	registered, err := m.Int64ObservableGauge(
		"portcullis.shard.registered",
		otelmetric.WithUnit("{shards}"),
		otelmetric.WithDescription("shards currently registered with the manager"),
	)
	if err != nil {
		return fmt.Errorf("create shard.registered metric: %w", err)
	}

	pending, err := m.Int64ObservableGauge(
		"portcullis.shard.pending",
		otelmetric.WithUnit("{shards}"),
		otelmetric.WithDescription("expected shards not yet registered"),
	)
	if err != nil {
		return fmt.Errorf("create shard.pending metric: %w", err)
	}

	heartbeatRTT, err := m.Float64ObservableGauge(
		"portcullis.shard.heartbeat_rtt",
		otelmetric.WithUnit("s"),
		otelmetric.WithDescription("last heartbeat round trip"),
	)
	if err != nil {
		return fmt.Errorf("create shard.heartbeat_rtt metric: %w", err)
	}

	stateDuration, err := m.Float64ObservableGauge(
		"portcullis.shard.state_duration",
		otelmetric.WithUnit("s"),
		otelmetric.WithDescription("time since the shard entered its current status"),
	)
	if err != nil {
		return fmt.Errorf("create shard.state_duration metric: %w", err)
	}

	lastEventAge, err := m.Float64ObservableGauge(
		"portcullis.shard.last_event_age",
		otelmetric.WithUnit("s"),
		otelmetric.WithDescription("time since the shard's last dispatched event"),
	)
	if err != nil {
		return fmt.Errorf("create shard.last_event_age metric: %w", err)
	}

	queueDepth, err := m.Int64ObservableGauge(
		"portcullis.bridge.queue_depth",
		otelmetric.WithUnit("{events}"),
		otelmetric.WithDescription("events waiting in the bridge queue"),
	)
	if err != nil {
		return fmt.Errorf("create bridge.queue_depth metric: %w", err)
	}

	inFlight, err := m.Int64ObservableGauge(
		"portcullis.bridge.in_flight_bytes",
		otelmetric.WithUnit("By"),
		otelmetric.WithDescription("bytes queued, delivering, or held by the bridge"),
	)
	if err != nil {
		return fmt.Errorf("create bridge.in_flight_bytes metric: %w", err)
	}

	_, err = m.RegisterCallback(
		func(_ context.Context, ob otelmetric.Observer) error {
			shards := sources.Shards()

			for id, isUp := range shards.Up {
				v := int64(0)
				if isUp {
					v = 1
				}

				ob.ObserveInt64(up, v, otelmetric.WithAttributes(attribute.Int("shard_id", id)))
			}

			ob.ObserveInt64(expected, shards.Expected)
			ob.ObserveInt64(registered, shards.Registered)
			ob.ObserveInt64(pending, shards.Pending)

			for status, count := range shards.ByStatus {
				ob.ObserveInt64(byStatus, count, otelmetric.WithAttributes(attribute.String("status", status)))
			}

			for id, rtt := range shards.HeartbeatRTT {
				ob.ObserveFloat64(heartbeatRTT, rtt, otelmetric.WithAttributes(attribute.Int("shard_id", id)))
			}

			for id, duration := range shards.StateDuration {
				ob.ObserveFloat64(stateDuration, duration, otelmetric.WithAttributes(attribute.Int("shard_id", id)))
			}

			for id, age := range shards.LastEventAge {
				ob.ObserveFloat64(lastEventAge, age, otelmetric.WithAttributes(attribute.Int("shard_id", id)))
			}

			bridges := sources.Bridges()

			for name, depth := range bridges.QueueDepth {
				ob.ObserveInt64(queueDepth, depth, otelmetric.WithAttributes(attribute.String("bridge", name)))
			}

			for name, size := range bridges.InFlightBytes {
				ob.ObserveInt64(inFlight, size, otelmetric.WithAttributes(attribute.String("bridge", name)))
			}

			return nil
		},
		up, byStatus, expected, registered, pending, heartbeatRTT, stateDuration, lastEventAge,
		queueDepth, inFlight,
	)
	if err != nil {
		return fmt.Errorf("register gauges callback: %w", err)
	}

	return nil
}
