"""Run the local project with a private MySQL 8 instance (Windows, Python 3)."""
from contextlib import contextmanager
from pathlib import Path
import os
import re
import secrets
import shutil
import socket
import subprocess as sp
import tempfile
import time

BASE = Path(__file__).resolve().parent
JAR = BASE / "target/cleaning-backend-0.2.0.jar"


def program(name):
    path = shutil.which(name)
    if not path:
        raise RuntimeError(f"Required program is missing from PATH: {name}")
    return path


def java():
    info = sp.check_output([program("java"), "-XshowSettings:properties", "-version"],
                           stderr=sp.STDOUT, text=True, errors="replace")
    home = re.search(r"(?m)^\s*java\.home = ([^\r\n]+)", info).group(1).strip()
    return str(Path(home, "bin", "java.exe" if os.name == "nt" else "java"))


@contextmanager
def database(root):
    server, client = program("mysqld"), program("mysql")
    root.mkdir(parents=True, exist_ok=True)
    data = root / "data"
    options = [server, "--no-defaults", f"--datadir={data}", "--innodb-buffer-pool-size=64M"]
    if not data.exists():
        print("Initializing project MySQL data...", flush=True)
        sp.run(options + ["--initialize-insecure", "--console"], check=True)

    with tempfile.TemporaryDirectory() as scratch:
        scratch = Path(scratch)
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            port = sock.getsockname()[1]
        admin, reader = secrets.token_hex(24), secrets.token_hex(24)
        init = scratch / "init.sql"
        init.write_text(
            f"ALTER USER 'root'@'localhost' IDENTIFIED BY '{admin}';\n"
            "CREATE DATABASE IF NOT EXISTS cleaning_demo CHARACTER SET utf8mb4;\n"
            f"CREATE USER IF NOT EXISTS 'cleaning_reader'@'localhost' IDENTIFIED BY '{reader}';\n"
            f"ALTER USER 'cleaning_reader'@'localhost' IDENTIFIED BY '{reader}';\n"
            "GRANT SELECT ON cleaning_demo.* TO 'cleaning_reader'@'localhost';\n", encoding="ascii")
        cfg = scratch / "client.cnf"
        cfg.write_text(f"[client]\nuser=root\npassword={admin}\n", encoding="ascii")
        command = [client, f"--defaults-file={cfg}", "--protocol=TCP", "-h127.0.0.1", f"-P{port}",
                   "--connect-timeout=2", "--default-character-set=utf8mb4", "-NB", "cleaning_demo"]

        def sql(text, *, check=True):
            return sp.run(command, input=text.encode("utf-8"), capture_output=True,
                          check=check, timeout=15)

        log = root / "mysql.log"
        with log.open("ab") as stream:
            db = sp.Popen(options + [f"--port={port}", "--bind-address=127.0.0.1", "--mysqlx=0",
                                      f"--init-file={init}", "--console"], stdout=stream, stderr=sp.STDOUT,
                          creationflags=getattr(sp, "CREATE_NEW_PROCESS_GROUP", 0))
        ready = False
        try:
            for _ in range(100):
                if db.poll() is not None:
                    raise RuntimeError(f"Project MySQL stopped. See {log}")
                if sql("SELECT 1", check=False).returncode == 0:
                    ready = True
                    break
                time.sleep(.25)
            if not ready:
                raise RuntimeError(f"Project MySQL not ready. See {log}")
            init.unlink()
            if not (root / "schema-v1.ready").exists():
                result = sql((BASE / "db/setup.sql").read_text(encoding="utf-8"), check=False)
                if result.returncode:
                    raise RuntimeError(result.stderr.decode(errors="replace"))
                (root / "schema-v1.ready").touch()
            if not (root / "schema-v2.ready").exists():
                result = sql((BASE / "db/v2_quote_options.sql").read_text(encoding="utf-8"), check=False)
                if result.returncode:
                    raise RuntimeError(result.stderr.decode(errors="replace"))
                (root / "schema-v2.ready").touch()
            yield dict(os.environ, DB_URL=f"jdbc:mysql://127.0.0.1:{port}/cleaning_demo?sslMode=DISABLED&allowPublicKeyRetrieval=true",
                       DB_USER="cleaning_reader", DB_PASSWORD=reader), sql
        finally:
            if ready and db.poll() is None:
                sql("SHUTDOWN", check=False)
            try:
                db.wait(timeout=15)
            except sp.TimeoutExpired:
                db.terminate()
                db.wait(timeout=15)


if __name__ == "__main__":
    if not JAR.is_file():
        raise SystemExit("Run mvn package first.")
    try:
        with database(Path(os.environ["LOCALAPPDATA"]) / "CleaningGraduationDemo" / "v1") as (env, _):
            port = os.environ.get("SERVER_PORT", "8080")
            print(f"Service catalog: http://127.0.0.1:{port}/api/v1/services", flush=True)
            raise SystemExit(sp.call([java(), "-jar", str(JAR)], env=env))
    except KeyboardInterrupt:
        pass
