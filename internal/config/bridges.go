package config

import (
	"bytes"
	"errors"
	"fmt"
	"sort"
	"strings"

	"github.com/ShadyDonkey/portcullis/internal/bridge"
	"github.com/pelletier/go-toml/v2"
)

type BridgeEntry struct {
	Name    string
	Factory bridge.Factory
	Config  bridge.Config
}

func (c BridgeDefaultsConfig) Validate() error {
	var errs []error

	if c.QueueSlots != nil && *c.QueueSlots <= 0 {
		errs = append(errs, errors.New("bridges.default_queue_slots must be greater than zero"))
	}

	if c.QueueByteCap != nil && *c.QueueByteCap <= 0 {
		errs = append(errs, errors.New("bridges.default_queue_byte_cap must be greater than zero"))
	}

	return errors.Join(errs...)
}

func decodeBridges(raw map[string]any) (BridgeDefaultsConfig, []BridgeEntry, error) {
	defaultsRaw, tables, errs := partitionBridges(raw)

	var defaults BridgeDefaultsConfig
	if len(defaultsRaw) > 0 {
		if err := decodeStrict("bridges", defaultsRaw, &defaults); err != nil {
			errs = append(errs, err)
		} else if valErr := defaults.Validate(); valErr != nil {
			errs = append(errs, valErr)
		}
	}

	names := make([]string, 0, len(tables))
	for name := range tables {
		names = append(names, name)
	}

	sort.Strings(names)

	entries := make([]BridgeEntry, 0, len(tables))

	for _, name := range names {
		factory, ok := bridge.Lookup(name)

		if !ok {
			errs = append(errs, bridge.UnknownError(name))
			continue
		}

		cfg := factory.NewConfig()
		if err := decodeStrict("bridges."+name, tables[name], cfg); err != nil {
			errs = append(errs, err)
			continue
		}

		if !cfg.IsEnabled() {
			continue
		}

		if err := cfg.Validate(); err != nil {
			errs = append(errs, prefixErrors(name, err))
			continue
		}

		entries = append(
			entries, BridgeEntry{
				Name:    name,
				Factory: factory,
				Config:  cfg,
			},
		)
	}

	return defaults, entries, errors.Join(errs...)
}

func partitionBridges(raw map[string]any) (map[string]any, map[string]map[string]any, []error) {
	defaultsRaw := make(map[string]any)
	tables := make(map[string]map[string]any)
	var errs []error

	names := make([]string, 0, len(raw))
	for name := range raw {
		names = append(names, name)
	}

	sort.Strings(names)

	for _, name := range names {
		val := raw[name]

		switch name {
		case "default_queue_slots", "default_queue_byte_cap":
			defaultsRaw[name] = val
		default:
			if table, ok := val.(map[string]any); ok {
				tables[name] = table
				continue
			}

			if _, isBridge := bridge.Lookup(name); isBridge {
				errs = append(errs, fmt.Errorf("bridges.%s: expected a table", name))
				continue
			}

			defaultsRaw[name] = val
		}
	}

	return defaultsRaw, tables, errs
}

func decodeStrict(scope string, table map[string]any, dst any) error {
	data, err := toml.Marshal(table)
	if err != nil {
		return fmt.Errorf("%s: %w", scope, err)
	}

	dec := toml.NewDecoder(bytes.NewReader(data))
	dec.DisallowUnknownFields()

	if decodeErr := dec.Decode(dst); decodeErr != nil {
		if strict, ok := errors.AsType[*toml.StrictMissingError](decodeErr); ok {
			keys := make([]string, 0, len(strict.Errors))
			for _, missing := range strict.Errors {
				keys = append(keys, strings.Join(missing.Key(), "."))
			}

			return fmt.Errorf("%s: unknown key(s): %s", scope, strings.Join(keys, ", "))
		}

		return fmt.Errorf("%s: %w", scope, decodeErr)
	}

	return nil
}

func prefixErrors(name string, err error) error {
	if joined, ok := err.(interface{ Unwrap() []error }); ok {
		out := make([]error, 0, len(joined.Unwrap()))

		for _, e := range joined.Unwrap() {
			out = append(out, fmt.Errorf("bridges.%s: %w", name, e))
		}

		return errors.Join(out...)
	}

	return fmt.Errorf("bridges.%s: %w", name, err)
}
