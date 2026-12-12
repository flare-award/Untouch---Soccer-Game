# Networking roadmap (not implemented)

The current match runs locally in one browser process and has no socket transport. Radmin VPN is not integrated and a LAN/custom room cannot currently be hosted or joined.

A LAN milestone should separate the transport API from match state, bind a host to a configurable UDP port, exchange versioned room/join information, and run movement/ball/goal simulation on the host. Clients should send input intents rather than authoritative ball transforms; snapshots need sequence numbers, timestamps and interpolation. Validate every action, rate-limit messages, handle host loss explicitly, and never award persistent rank/currency from an untrusted client. VPN/IP connectivity does not provide accounts, discovery, NAT traversal, global matchmaking, or cheat resistance.
