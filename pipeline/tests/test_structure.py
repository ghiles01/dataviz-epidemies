"""Vérifie que tous les modules du pipeline s'importent."""
import importlib

import pytest

MODULES = [
    "pipeline.config",
    "pipeline.sources.sentinelles",
    "pipeline.sources.flunet",
    "pipeline.sources.manuelles",
    "pipeline.sources.vaccination",
    "pipeline.transformation.croisements",
    "pipeline.transformation.saisons",
    "pipeline.chargement.base",
    "pipeline.export",
]


@pytest.mark.parametrize("module", MODULES)
def test_import(module):
    importlib.import_module(module)
