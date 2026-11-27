package httpserver

import (
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/hex"
	"fmt"
	"log/slog"
	"net/http"

	"github.com/ShadyDonkey/portcullis/internal/state"
)

func HashKey(store state.HTTPStore, key string) ([sha256.Size]byte, error) {
	if key != "" {
		digest := sha256.Sum256([]byte(key))
		return digest, nil
	}

	stored, found, err := store.GetHTTPAuthDigest()

	if err != nil {
		return [sha256.Size]byte{}, fmt.Errorf("httpserver: failed to get stored auth digest: %w", err)
	}

	if found {
		var digest [sha256.Size]byte
		copy(digest[:], stored)

		return digest, nil
	}

	random := make([]byte, 32)

	if _, err := rand.Read(random); err != nil {
		return [sha256.Size]byte{}, fmt.Errorf("httpserver: failed to generate random data: %w", err)
	}

	newKey := hex.EncodeToString(random)
	digest := sha256.Sum256([]byte(newKey))

	if err := store.PutHTTPAuthDigest(digest[:]); err != nil {
		return [sha256.Size]byte{}, fmt.Errorf("httpserver: failed to store stored auth digest: %w", err)
	}

	slog.Info(fmt.Sprintf("HTTP auth key generated, this will only be shown once: %s", newKey))

	return digest, nil
}

func (s *Server) protect(h http.HandlerFunc, on bool) http.HandlerFunc {
	if !on {
		return h
	}

	return func(w http.ResponseWriter, r *http.Request) {
		sum := sha256.Sum256([]byte(r.Header.Get(s.cfg.AuthHeader)))

		if subtle.ConstantTimeCompare(sum[:], s.cfg.AuthDigest[:]) != 1 {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusUnauthorized)
			_, _ = w.Write([]byte("Unauthorized"))

			return
		}

		h(w, r)
	}
}
