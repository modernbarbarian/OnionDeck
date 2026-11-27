#!/usr/bin/env python3
"""Fake OnionHopV3.Cli REPL mimicking the real one's output format."""
import sys

CONNECTED = False

def prompt():
    sys.stdout.write("onionhop [connected]> " if CONNECTED else "onionhop> ")
    sys.stdout.flush()

def line(s):
    sys.stdout.write(s + "\n")
    sys.stdout.flush()

def main():
    global CONNECTED
    line("OnionHop CLI fake banner")
    line("Type 'help'.")
    prompt()
    for raw in sys.stdin:
        cmd = raw.strip()
        if not cmd:
            prompt(); continue
        if cmd in ("quit", "exit", "q"):
            break
        if cmd == "json on":
            line("  \n  • JSON output ON.")
        elif cmd == "json off":
            line("  \n  • JSON output OFF.")
        elif cmd == "logs off":
            line("  \n  • Engine/Tor log stream OFF.")
        elif cmd == "logs on":
            line("  \n  • Engine/Tor log stream ON.")
        elif cmd.startswith("connect"):
            line("  • Smart Connect: analyzing your network...")
            line("  ✓ Connected via manual after 1.2s.  IP 1.2.3.4   SOCKS 127.0.0.1:9050")
            CONNECTED = True
        elif cmd == "disconnect" or cmd == "stop":
            line("  • Disconnected.")
            CONNECTED = False
        elif cmd == "status":
            conn = "true" if CONNECTED else "false"
            st = "Connected" if CONNECTED else "Disconnected"
            ip = "1.2.3.4" if CONNECTED else "--"
            line('{"connected":%s,"status":"%s","ip":"%s","socks":9050,"lan":false}' % (conn, st, ip))
        elif cmd == "newnym" or cmd == "identity":
            line("  • Requesting a new circuit...")
            line("  • New Tor circuit requested.")
        elif cmd.startswith("exit-country"):
            line("  • Changing exit country...")
            line("  • Connected.")
        elif cmd == "version" or cmd == "--version":
            line("OnionHop CLI 3.12.0  (build abcdef1234)")
        elif cmd == "deps" or cmd == "dependencies":
            line("  • Ensuring dependencies...")
            line("  • Dependencies are ready.")
        elif cmd.startswith("snowflake"):
            line("  • Snowflake proxy: serving (0 connections, unknown NAT)")
        elif cmd.startswith("scan"):
            line("  • probing bridges...")
            line("  • scan complete")
        elif cmd in ("update-bridges", "refresh-bridges"):
            line("  • Bridges updated.")
        else:
            line("  ! Unknown command: " + cmd)
        prompt()
    line("bye")

if __name__ == "__main__":
    main()
