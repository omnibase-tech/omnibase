package main

import (
	"testing"

	"github.com/stretchr/testify/require"
)

const authpwVerifier = "SCRAM-SHA-256$4096:TspZ6T01lVZJ+4EZSZyQfg==$pk/QfPCmSUfnZ55gI93rvaZeES9C7vJkU1BnRoI9xx4=:Ss8DQJDG0L3xENaHOjcHv5v0wv8gxc4FU1R5ABIZm1k="

func TestMatchesScramVerifier(t *testing.T) {
	require.True(t, matchesScramVerifier("authpw", authpwVerifier))
	require.False(t, matchesScramVerifier("changed", authpwVerifier))
}

func TestMatchesScramVerifierRejectsOtherFormats(t *testing.T) {
	for _, stored := range []string{
		"",
		"md5a3556571e93b0d20722ba62be61e8c2d",
		"SCRAM-SHA-256$4096$x:y",
		"SCRAM-SHA-256$none:TspZ6T01lVZJ+4EZSZyQfg==$x:y",
		"SCRAM-SHA-256$4096:not base64$x:y",
	} {
		require.False(t, matchesScramVerifier("authpw", stored), stored)
	}
}
