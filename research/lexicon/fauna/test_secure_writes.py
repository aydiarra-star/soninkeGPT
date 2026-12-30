#!/usr/bin/env python3
"""Tests POSIX des garde-fous d'écriture des trois scripts de build."""
import importlib.util
import os
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD_FILES = ["lot01_build.py", "lot02_build.py", "lot03_build.py"]


def load_build(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def expect_refusal(fn, label):
    try:
        fn()
    except SystemExit:
        return
    raise AssertionError(f"Refus attendu mais absent : {label}")


def exercise(module, root):
    module.HERE = root
    output = os.path.join(root, "safe.csv")
    module._open_dest_secure(output, ["col"], [["initial"]], False)
    expect_refusal(
        lambda: module._open_dest_secure(output, ["col"], [["overwrite"]], False),
        "O_EXCL"
    )

    alias = os.path.join(root, "alias.csv")
    os.link(output, alias)
    module._open_dest_secure(output, ["col"], [["replacement"]], True)
    with open(alias, encoding="utf-8-sig") as f:
        assert "initial" in f.read(), "le hardlink a été modifié"
    with open(output, encoding="utf-8-sig") as f:
        assert "replacement" in f.read(), "le remplacement explicite a échoué"

    link = os.path.join(root, "link.csv")
    os.symlink(alias, link)
    expect_refusal(
        lambda: module._open_dest_secure(link, ["col"], [["bad"]], True),
        "symlink final"
    )

    outside = tempfile.mkdtemp(prefix="fauna-outside-")
    escape = os.path.join(root, "escape")
    os.symlink(outside, escape)
    expect_refusal(
        lambda: module._open_dest_secure(os.path.join(escape, "bad.csv"),
                                         ["col"], [["bad"]], False),
        "symlink de répertoire intermédiaire"
    )
    assert not os.path.exists(os.path.join(outside, "bad.csv"))


def main():
    if os.name != "posix":
        print("SKIP : tests dir_fd/O_NOFOLLOW réservés à POSIX")
        return 0
    for index, filename in enumerate(BUILD_FILES):
        with tempfile.TemporaryDirectory(prefix="fauna-build-test-") as root:
            module = load_build(f"fauna_build_{index}", os.path.join(HERE, filename))
            exercise(module, root)
        print(f"[OK] {filename}")
    print("TESTS SÉCURITÉ : OK (symlinks, O_EXCL, remplacement atomique, hardlink)")
    print("LIMITE : déplacement concurrent d'un répertoire déjà ouvert non garanti.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
