package bridge

import (
	"context"
	"errors"
	"log/slog"

	"github.com/ShadyDonkey/portcullis/internal/cfgtypes"
)

type Bridge interface {
	Deliver(e *Event) error
	Close(ctx context.Context) error
}

type InFlightReporter interface {
	InFlightBytes() int64
}

type Env struct {
	Name   string
	Logger *slog.Logger
	Fatal  func(error)
}

type QueueSettings struct {
	Slots   int
	ByteCap int64
}

type Base struct {
	Enabled      bool               `toml:"enabled"`
	QueueSlots   *int               `toml:"queue_slots"`
	QueueByteCap *cfgtypes.ByteSize `toml:"queue_byte_cap"`
}

func (b *Base) IsEnabled() bool {
	return b.Enabled
}

func (b *Base) Queue() QueueSettings {
	var settings QueueSettings

	if b.QueueSlots != nil {
		settings.Slots = *b.QueueSlots
	}

	if b.QueueByteCap != nil {
		settings.ByteCap = int64(*b.QueueByteCap)
	}

	return settings
}

func (b *Base) Validate() error {
	var errs []error

	if b.QueueSlots != nil && *b.QueueSlots <= 0 {
		errs = append(errs, errors.New("queue_slots must be greater than zero"))
	}

	if b.QueueByteCap != nil && *b.QueueByteCap <= 0 {
		errs = append(errs, errors.New("queue_byte_cap must be greater than zero"))
	}

	return errors.Join(errs...)
}
