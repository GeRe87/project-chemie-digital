import json
from pathlib import Path

import numpy as np
from numpy.testing import assert_allclose, assert_array_equal
from rdflib import Dataset, Namespace, URIRef
from scipy.stats import f, t


def main():
    base = "https://w3id.org/project-chemie-digital"
    cd = Namespace(f"{base}/ontology/")
    ex = Namespace(f"{base}/resource/")


    dataset = Dataset()
    dataset.parse(Path("ontology/dataset/chemometrics-level10-data.trig"), format="trig")
    graph = dataset.graph(URIRef(f"{base}/graph/data/level10-doe-i"))
    runs = sorted(graph.objects(ex["l10-recovery"], cd.hasObservation),
                  key=lambda run: int(graph.value(run, cd.position)))
    conditions = np.array([int(graph.value(run, cd.numericValue)) - 1 for run in runs])
    y = np.array([float(graph.value(run, cd.pairedValue)) for run in runs])
    assert_array_equal(np.bincount(conditions), [3, 3, 3, 3])

    a = 2 * (conditions % 2) - 1
    b = 2 * (conditions // 2) - 1
    X = np.column_stack([np.ones_like(a), a, b, a * b])
    n, p = X.shape
    beta, _, rank, _ = np.linalg.lstsq(X, y, rcond=None)
    assert rank == p == 4
    assert_array_equal(X.T @ X, n * np.eye(p))
    assert_array_equal(X.T @ y, [720, 96, 12, 60])
    assert_allclose(beta, [60, 8, 1, 5])
    fitted = X @ beta
    assert_allclose(fitted[::3], [56, 62, 48, 74])
    residuals = y - fitted
    assert_allclose(residuals, np.tile([-3, 0, 3], 4), atol=1e-12)
    sse = float(residuals @ residuals)
    nu = n - rank
    mse = sse / nu
    assert_allclose([sse, nu, mse], [72, 8, 9])

    saturated = X[::3]
    _, s_residuals, s_rank, _ = np.linalg.lstsq(saturated, y[::3], rcond=None)
    assert len(saturated) - s_rank == 0 and s_residuals.size == 0

    covariance = mse * np.linalg.solve(X.T @ X, np.eye(p))
    contrasts = np.array([
        [0, 2, 0, 0], [0, 0, 2, 0], [0, 0, 0, 2],
        [0, 2, 0, -2], [0, 2, 0, 2], [0, 0, 2, -2], [0, 0, 2, 2],
    ])
    effects = contrasts @ beta
    sem = np.sqrt(np.diag(contrasts @ covariance @ contrasts.T))
    limits = effects[:, None] + np.outer(sem * t.ppf(.975, nu), [-1, 1])
    assert_allclose(effects, [16, 2, 10, 6, 26, -8, 12])
    assert_allclose(sem[:3], np.sqrt(3))
    assert_allclose(sem[3:], np.sqrt(6))
    assert_allclose(limits[:3], [[12.01, 19.99], [-1.99, 5.99], [6.01, 13.99]], atol=.005)
    assert_allclose(limits[-2:], [[-13.65, -2.35], [6.35, 17.65]], atol=.005)

    def nested(columns):
        model = X[:, columns]
        reduced, _, reduced_rank, _ = np.linalg.lstsq(model, y, rcond=None)
        delta = y - model @ reduced
        reduced_sse = float(delta @ delta)
        q = rank - reduced_rank
        assert q > 0
        F = (reduced_sse - sse) / q / mse
        return reduced_sse, F, f.sf(F, q, nu)

    global_test, ab_test, b_family = nested([0]), nested([0, 1, 2]), nested([0, 1])
    t_beta = beta[1:] / np.sqrt(np.diag(covariance)[1:])
    assert_allclose([global_test[:2], ab_test[:2], b_family[:2]],
                    [[1152, 40], [372, 100/3], [384, 52/3]])
    assert_allclose(ab_test[1], t_beta[2] ** 2)
    a_ss = n * beta[1] ** 2
    assert_allclose([a_ss / global_test[0], a_ss / (a_ss + sse)], [2/3, 32/35])

    def second_order(settings):
        x, z = np.asarray(settings).T
        return np.column_stack([np.ones(len(x)), x, z, x*z, x*x, z*z])

    corners = list(zip(a[::3], b[::3]))
    all_levels = [(x, z) for z in (-1, 0, 1) for x in (-1, 0, 1)]
    design_ranks = [
        int(np.linalg.matrix_rank(second_order(settings)))
        for settings in [corners, corners + [(0, 0)], all_levels]
    ]
    assert design_ranks == [4, 5, 6]
    print(json.dumps({
        "beta": beta.round(8).tolist(), "effects_and_simple_effects": effects.round(8).tolist(),
        "effect_intervals": limits.round(5).tolist(), "SSE": sse, "MSE": mse,
        "two_sided_t_p": (2 * t.sf(abs(t_beta), nu)).tolist(),
        "global_test": global_test, "add_AB_test": ab_test, "add_B_and_AB_test": b_family,
        "second_order_ranks": design_ranks,
    }, indent=2))


if __name__ == "__main__":
    main()
