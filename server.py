#!/usr/bin/env python3
"""Serve the BIP-39 Educational Laboratory on localhost."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse
import os


class LocalOnlyServer(ThreadingHTTPServer):
    allow_reuse_address = True


def valid_port(value):
    """Return a valid TCP port or give argparse a readable error."""
    try:
        port = int(value)
    except ValueError as error:
        raise argparse.ArgumentTypeError("port must be a whole number") from error
    if not 1 <= port <= 65535:
        raise argparse.ArgumentTypeError("port must be between 1 and 65535")
    return port


def main():
    parser = argparse.ArgumentParser(description="Run the local BIP-39 visualizer")
    parser.add_argument("port", nargs="?", type=valid_port, help="optional port, for example 9000")
    parser.add_argument("-p", "--port", dest="port_option", metavar="PORT", type=valid_port, help="localhost port")
    args = parser.parse_args()

    environment_port = os.environ.get("BIP39_PORT")
    if args.port_option is not None:
        port = args.port_option
    elif args.port is not None:
        port = args.port
    elif environment_port:
        try:
            port = valid_port(environment_port)
        except argparse.ArgumentTypeError as error:
            parser.error(f"BIP39_PORT: {error}")
    else:
        port = 8080

    project_directory = Path(__file__).resolve().parent
    os.chdir(project_directory)
    address = ("127.0.0.1", port)
    try:
        server = LocalOnlyServer(address, SimpleHTTPRequestHandler)
    except OSError as error:
        parser.error(f"could not use port {port}: {error}")
    url = f"http://127.0.0.1:{port}"

    print(f"BIP-39 Educational Laboratory is running at {url}")
    print("Press Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping local server.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
