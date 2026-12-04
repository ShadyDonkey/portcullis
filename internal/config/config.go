package config

import (
	"log/slog"

	"github.com/ShadyDonkey/portcullis/internal/cfgtypes"
)

type Config struct {
	Discord        DiscordConfig        `toml:"discord"`
	Portcullis     PortcullisConfig     `toml:"portcullis"`
	HTTP           HTTPConfig           `toml:"http"`
	Observability  ObservabilityConfig  `toml:"observability"`
	Log            LogConfig            `toml:"log"`
	RawBridges     map[string]any       `toml:"bridges"`
	BridgeDefaults BridgeDefaultsConfig `toml:"-"`
	Bridges        []BridgeEntry        `toml:"-"`
}

type BridgeDefaultsConfig struct {
	QueueSlots   *int               `toml:"default_queue_slots"`
	QueueByteCap *cfgtypes.ByteSize `toml:"default_queue_byte_cap"`
}

type DiscordConfig struct {
	Token      cfgtypes.EnvSecret `toml:"token"`
	Intents    []string           `toml:"intents"`
	Sharding   ShardingConfig     `toml:"sharding"`
	APIBaseURL cfgtypes.EnvVar    `toml:"api_base_url"`
}

type ShardingConfig struct {
	ReshardCheckInterval *cfgtypes.Duration `toml:"reshard_check_interval"`
	ShardCountOverride   *int               `toml:"shard_count_override"`
}

type PortcullisConfig struct {
	Publish   []string `toml:"publish"`
	StatePath string   `toml:"state_path"`
}

type HTTPConfig struct {
	Enabled bool              `toml:"enabled"`
	Listen  string            `toml:"listen"`
	Auth    HTTPAuthConfig    `toml:"auth"`
	ZRoutes HTTPZRoutesConfig `toml:"zroutes"`
	Stats   HTTPStatsConfig   `toml:"stats"`
}

type HTTPAuthConfig struct {
	Enabled bool               `toml:"enabled"`
	Header  string             `toml:"header"`
	Key     cfgtypes.EnvSecret `toml:"key"`
}

type HTTPZRoutesConfig struct {
	DisableAuth bool `toml:"disable_auth"`
}

type HTTPStatsConfig struct {
	Enabled     bool `toml:"enabled"`
	DisableAuth bool `toml:"disable_auth"`
}

func (c HTTPConfig) ZRoutesProtected() bool {
	return c.Auth.Enabled && !c.ZRoutes.DisableAuth
}

func (c HTTPConfig) StatsProtected() bool {
	return c.Auth.Enabled && !c.Stats.DisableAuth
}

func (c HTTPConfig) AnyProtected() bool {
	return c.ZRoutesProtected() || (c.Stats.Enabled && c.StatsProtected())
}

type ObservabilityConfig struct {
	OtelEnabled   bool `toml:"otel_enabled"`
	SentryEnabled bool `toml:"sentry_enabled"`
}

type LogConfig struct {
	Level  slog.Level `toml:"level"`
	Format string     `toml:"format"`
}
