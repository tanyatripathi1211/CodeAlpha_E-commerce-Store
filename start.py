#!/usr/bin/env python3
"""
Start the Tripathi Store development server.
Serves both Django API AND the frontend static files.
"""
import os
import subprocess
import sys
from pathlib import Path

BASE = Path(__file__).parent

def main():
    print("=" * 50)
    print("  🛒 Tripathi E-Commerce Store")
    print("=" * 50)
    print()
    print("  Starting Django development server...")
    print("  → API:      http://127.0.0.1:8000/api/")
    print("  → Frontend: http://127.0.0.1:8000/static/index.html")
    print("  → Admin:    http://127.0.0.1:8000/admin/")
    print()
    print("  Press Ctrl+C to stop")
    print("=" * 50)
    print()

    os.chdir(BASE / "backend")
    subprocess.run([sys.executable, "manage.py", "runserver", "8000"])

if __name__ == "__main__":
    main()
