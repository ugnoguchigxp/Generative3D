"""Builds the models: -- <where to> <file>/<name>... Run by ./make.ts."""
import importlib
import os
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(__file__))
import common

for it in sys.argv[sys.argv.index("--") + 2:]:
    file, name = it.split("/")
    common.kit.fresh()
    getattr(importlib.import_module(file), name)()
