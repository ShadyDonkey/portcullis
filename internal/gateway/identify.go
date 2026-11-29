package gateway

import (
	"context"
	"sync"
	"time"
)

type identifyBucket struct {
	sem  chan struct{}
	last time.Time
}

type IdentifyLimiter struct {
	buckets  []*identifyBucket
	interval time.Duration
}

func NewIdentifyLimiter(maxConcurrency int) *IdentifyLimiter {
	if maxConcurrency < 1 {
		maxConcurrency = 1
	}

	limiter := &IdentifyLimiter{
		buckets:  make([]*identifyBucket, maxConcurrency),
		interval: identifyInterval,
	}

	for i := range limiter.buckets {
		limiter.buckets[i] = &identifyBucket{
			sem: make(chan struct{}, 1),
		}
	}

	return limiter
}

// Acquire waits for a free identify slot for shardID and returns a release
// function. The slot stays held until release is called: release(true) once
// the IDENTIFY has been sent, release(false) to free the slot without
// counting an identify. Release is safe to call more than once.
func (l *IdentifyLimiter) Acquire(ctx context.Context, shardID int) (func(bool), error) {
	b := l.buckets[shardID%len(l.buckets)]

	select {
	case b.sem <- struct{}{}:
	case <-ctx.Done():
		return nil, ctx.Err()
	}

	if wait := l.interval - time.Since(b.last); wait > 0 {
		timer := time.NewTimer(wait)
		defer timer.Stop()

		select {
		case <-timer.C:
		case <-ctx.Done():
			<-b.sem
			return nil, ctx.Err()
		}
	}

	var releaseOnce sync.Once

	release := func(sent bool) {
		releaseOnce.Do(
			func() {
				if sent {
					b.last = time.Now()
				}
				<-b.sem
			},
		)
	}

	return release, nil
}
