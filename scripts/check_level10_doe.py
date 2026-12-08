import json
from itertools import combinations, product
from pathlib import Path
from xml.etree import ElementTree

import numpy as np
from numpy.testing import assert_allclose, assert_array_equal
from rdflib import Dataset, Namespace
from rdflib.namespace import SKOS
from scipy.stats import f, t


def factorial_matrix(settings):
    a, b, c = np.asarray(settings).T
    return np.column_stack([np.ones(len(a)), a, b, c, a*b, a*c, b*c, a*b*c])


def quadratic_matrix(settings):
    codes = np.asarray(settings)
    return np.column_stack([factorial_matrix(codes)[:, :7], codes**2])


def stage_text(name, stage):
    asset = Path("apps/pitch/public/chemometrics/level10") / f"{name}.svg"
    root = ElementTree.parse(asset).getroot()
    group = root.find(f"./{{*}}g[@data-svg-stage='{stage}']")
    assert group is not None, (name, stage)
    return group.findall(".//{*}text")


def check_active_reactor(graph, cd, ex):
    observations = sorted(graph.objects(ex["l10-reactor-four-factor-reduction"], cd.hasObservation),
                          key=lambda run: int(graph.value(run, cd.position)))
    assert len(observations) == 19
    corners = [[1 if (row >> j) & 1 else -1 for j in range(4)] for row in range(16)]
    codes = np.array(corners + [[0] * 4] * 3)
    y = np.array([float(graph.value(run, cd.pairedValue)) for run in observations])
    main = np.column_stack([np.ones(len(y)), codes])
    pairs = [codes[:, i] * codes[:, j] for i, j in combinations(range(4), 2)]
    pure_error = np.sum((y[-3:] - y[-3:].mean())**2)
    assert_allclose(pure_error, 2)
    outcomes = []
    for terms in ((), pairs, pairs[:1]):
        matrix = np.column_stack([main, *terms])
        beta, _, rank, _ = np.linalg.lstsq(matrix, y, rcond=None)
        assert rank == matrix.shape[1]
        residuals = y - matrix @ beta
        sse = residuals @ residuals
        model_df = len(y) - rank
        lack_df = model_df - 2
        lack_f = ((sse - pure_error) / lack_df) / (pure_error / 2)
        outcomes.append([sse, f.sf(lack_f, lack_df, 2)])
        if len(terms) == 6:
            standard_errors = np.sqrt(np.diag(np.linalg.inv(matrix.T @ matrix)) * sse / model_df)
            pair_p = 2 * t.sf(np.abs(beta[-6:] / standard_errors[-6:]), model_df)
            assert_array_equal(pair_p < .05, [True, False, False, False, False, False])
    assert_allclose(outcomes, [[384.789474, .030783449], [3.289474, .939763712], [4.539474, .959021111]],
                    rtol=2e-7)
    assert_allclose(beta, [62.105263158, 4.125, 4.875, 2.875, 2.125, 4.875])

    shown = stage_text("reactor-plan-to-model", 4)
    def column(x):
        return [cell.text for line in shown for cell in line.findall("{*}tspan")
                if cell.attrib["x"] == str(x)]
    expected = {str(graph.value(run, SKOS.prefLabel)): float(value)
                for run, value in zip(observations, y)}
    assert len(set(column(101))) == len(observations)
    assert_array_equal([float(value) for value in column(649)], [expected[label] for label in column(101)])
    return {"runs": len(y), "pure_error_ss": float(pure_error), "sse_and_lack_of_fit_p": outcomes}


def main():
    base = "https://w3id.org/project-chemie-digital"
    cd = Namespace(f"{base}/ontology/")
    ex = Namespace(f"{base}/resource/")
    dataset = Dataset()
    dataset.parse("ontology/dataset/chemometrics-level10-data.trig", format="trig")
    graph = dataset.graph(f"{base}/graph/data/level10-doe-i")

    runs = sorted(graph.objects(ex["l10-reactor-corners"], cd.hasObservation),
                  key=lambda run: int(graph.value(run, cd.position)))
    conditions = np.array([int(graph.value(run, cd.numericValue)) - 1 for run in runs])
    y = np.array([float(graph.value(run, cd.pairedValue)) for run in runs])
    corners = np.array([(a, b, c) for c, b, a in product((-1, 1), repeat=3)])
    assert_array_equal(np.bincount(conditions), np.full(8, 3))
    X = factorial_matrix(corners[conditions])
    n, p = X.shape
    beta, _, rank, _ = np.linalg.lstsq(X, y, rcond=None)
    assert (n, p, rank) == (24, 8, 8)
    assert_array_equal(X.T @ X, 24 * np.eye(8))
    assert_array_equal(X.T @ y, [1440, 192, 240, 120, 96, 48, 0, 0])
    assert_allclose(beta, [60, 8, 10, 5, 4, 2, 0, 0], atol=1e-12)

    fitted = X @ beta
    assert_allclose(fitted[::3], [43, 47, 55, 75, 49, 61, 61, 89])
    assert_array_equal(y[3:6], [44, 47, 50])
    residuals = y - fitted
    assert_allclose(residuals, np.tile([-3, 0, 3], 8), atol=1e-12)
    sse = residuals @ residuals
    df = n - int(rank)
    mse = sse / df
    assert_allclose([sse, df, mse], [144, 16, 9])

    covariance = mse * np.linalg.inv(X.T @ X)
    effects = 2 * beta[1:]
    half_width = 2 * np.sqrt(np.diag(covariance)[1:]) * t.ppf(.975, df)
    assert_allclose(effects, [16, 20, 10, 8, 4, 0, 0], atol=1e-12)
    assert_allclose(half_width, 2.596343143)
    reduced = X[:, :4]
    intercept_main = np.linalg.lstsq(reduced, y, rcond=None)[0]
    reduced_error = y - reduced @ intercept_main
    reduced_sse = reduced_error @ reduced_error
    F = (reduced_sse - sse) / 4 / mse
    p_value = f.sf(F, 4, df)
    assert_allclose([reduced_sse, F, p_value], [624, 40/3, 5.7539067e-5])

    centre = list(graph.objects(ex["l10-reactor-centre"], cd.hasObservation))
    assert len(centre) == 3 and not set(centre).intersection(runs)
    assert all(int(graph.value(run, cd.numericValue)) == 9 for run in centre)
    observed_centre = sorted(float(graph.value(run, cd.pairedValue)) for run in centre)
    assert_array_equal(observed_centre, [57, 60, 63])
    assert_allclose(factorial_matrix([(0, 0, 0)]) @ beta, np.mean(observed_centre))
    slices = [(time, ph) for time in (-1, 0, 1) for ph in (-1, 0, 1)]
    before = factorial_matrix([(0, time, ph) for time, ph in slices]) @ beta
    after = factorial_matrix([(.7, time, ph) for time, ph in slices]) @ beta
    gains = (after - before).reshape(3, 3)
    assert_allclose(gains, [[1.4, 2.8, 4.2], [4.2, 5.6, 7.0], [7.0, 8.4, 9.8]])

    augmented = np.vstack([corners, [0, 0, 0]])
    with_faces = np.vstack([augmented, [(0, 1, 1), (1, 0, 1), (1, 1, 0)]])
    ranks = [int(np.linalg.matrix_rank(quadratic_matrix(points)))
             for points in (corners, augmented, with_faces)]
    assert ranks == [7, 8, 10]

    # Tie the rendered matrix to the authored standard order and numeric model.
    displayed = {}
    for node in stage_text("matrix", 2):
        displayed[(round(float(node.attrib["x"]), 4), int(node.attrib["y"]))] = node.text
    xs = [round(45 + (i + .5) * 910 / 9, 4) for i in range(1, 9)]
    visible = [[int(displayed[(x, 73 + 41 * row)].replace("−", "-")) for x in xs]
               for row in range(1, 9)]
    assert_array_equal(visible, factorial_matrix(corners))
    assert "F(4,16) = 13.33    ·    p ≈ 0.000058" in [n.text for n in stage_text("nested", 1)]
    print(json.dumps({
        "active_reactor": check_active_reactor(graph, cd, ex),
        "corner_runs": n, "centre_runs": len(centre), "beta": beta.round(8).tolist(),
        "SSE": round(sse, 8), "MSE": round(mse, 8), "residual_df": df,
        "effects": effects.round(8).tolist(), "effect_ci_half_width_pp": round(float(half_width[0]), 6),
        "interaction_test": [round(reduced_sse, 8), F, p_value],
        "seven_kelvin_changes_pp": gains.round(8).tolist(), "second_order_ranks": ranks,
    }, indent=2))


if __name__ == "__main__":
    main()
