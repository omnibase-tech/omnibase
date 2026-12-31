package main

import (
	"context"
	"crypto/hmac"
	"crypto/pbkdf2"
	"crypto/sha256"
	"encoding/base64"
	"errors"
	"strconv"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

const insufficientPrivilege = "42501"

func unchangedPasswords(ctx context.Context, conn *pgx.Conn, cfg bootstrapConfig) (map[string]bool, error) {
	configured := map[string]string{cfg.AuthUser: cfg.AuthPassword, cfg.PermUser: cfg.PermPassword}
	if cfg.AuthenticatorUser != "" {
		configured[cfg.AuthenticatorUser] = cfg.AuthenticatorPassword
	}

	unchanged := make(map[string]bool, len(configured))
	for user, password := range configured {
		var stored *string
		err := conn.QueryRow(ctx, "SELECT rolpassword FROM pg_catalog.pg_authid WHERE rolname = $1", user).Scan(&stored)
		var pgErr *pgconn.PgError
		switch {
		case errors.Is(err, pgx.ErrNoRows):
			continue
		case errors.As(err, &pgErr) && pgErr.Code == insufficientPrivilege:
			return nil, nil
		case err != nil:
			return nil, err
		}
		unchanged[user] = stored != nil && matchesScramVerifier(password, *stored)
	}
	return unchanged, nil
}

func matchesScramVerifier(password, verifier string) bool {
	parts := strings.Split(verifier, "$")
	if len(parts) != 3 || parts[0] != "SCRAM-SHA-256" {
		return false
	}
	iterationText, saltText, ok := strings.Cut(parts[1], ":")
	if !ok {
		return false
	}
	iterations, err := strconv.Atoi(iterationText)
	if err != nil || iterations < 1 {
		return false
	}
	salt, err := base64.StdEncoding.DecodeString(saltText)
	if err != nil {
		return false
	}
	storedKeyText, _, _ := strings.Cut(parts[2], ":")
	storedKey, err := base64.StdEncoding.DecodeString(storedKeyText)
	if err != nil {
		return false
	}

	salted, err := pbkdf2.Key(sha256.New, password, salt, iterations, sha256.Size)
	if err != nil {
		return false
	}
	mac := hmac.New(sha256.New, salted)
	mac.Write([]byte("Client Key"))
	expected := sha256.Sum256(mac.Sum(nil))
	return hmac.Equal(expected[:], storedKey)
}
