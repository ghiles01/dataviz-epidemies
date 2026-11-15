"""Vérifie que tous les modules du pipeline s'importent (à remplacer par de vrais tests)."""
import importlib

import pytest

MODULES = [
    "pipeline.config",
    "pipeline.sources.sentinelles",
    "pipeline.sources.flunet",
    "pipeline.sources.manuelles",
    "pipeline.transformation.saisons",
    "pipeline.chargement.base",
    "pipeline.export",
]


@pytest.mark.parametrize("module", MODULES)
def test_import(module):
    importlib.import_module(module)
