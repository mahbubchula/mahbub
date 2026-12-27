"""Do goals drive travel or follow it?

Compares three ways of asking about goals in three simulated worlds.
Needs Python 3 and NumPy. Runs in well under one minute.
"""
import json
import numpy as np

SEED, R = 20261227, 300


def fit(X, y, cl, ncl, it=12):
    """Logit with standard errors clustered by person."""
    b = np.zeros(X.shape[1])
    for _ in range(it):
        p = 1 / (1 + np.exp(-(X @ b)))
        W = p * (1 - p)
        s = np.linalg.solve((X * W[:, None]).T @ X, X.T @ (y - p))
        b += s
        if np.abs(s).max() < 1e-7:
            break
    p = 1 / (1 + np.exp(-(X @ b)))
    W = p * (1 - p)
    Hi = np.linalg.inv((X * W[:, None]).T @ X)
    S = X * (y - p)[:, None]
    M = np.column_stack([np.bincount(cl, S[:, k], ncl) for k in range(X.shape[1])])
    return b, np.sqrt(np.diag(Hi @ (M.T @ M) @ Hi * ncl / (ncl - 1)))


def sim(N, T, theta, omega, shift, rng, miss=.2):
    """theta: goals cause choice. omega: choice rewrites stated goals. shift: effect of feedback on goals."""
    mu = .7 * rng.normal(size=N)
    a = .4 * mu + .9 * rng.normal(size=N)
    e = .7 * rng.normal(size=(N, T))
    r = (rng.random((N, T)) < .4) * 1.
    g = mu[:, None] + e + shift * r
    x = rng.normal(size=(N, T))
    y, lag = np.zeros((N, T)), np.zeros((N, T))
    prev = (rng.random(N) < .5) * 1.
    for t in range(T):
        lag[:, t] = prev
        u = a + theta * g[:, t] - .8 * x[:, t] + .5 * (prev - .5)
        y[:, t] = rng.random(N) < 1 / (1 + np.exp(-u))
        prev = y[:, t]
    pre = g + .4 * rng.normal(size=(N, T))
    post = g + omega * (2 * y - 1) / 2 + .4 * rng.normal(size=(N, T))
    return y, x, lag, pre, post, r, rng.random((N, T)) > miss


def survey(d):
    """Ordinary survey: one report per person, asked after the trip."""
    y, x, lag, pre, post, r, k = d
    N = len(y)
    b, s = fit(np.column_stack([np.ones(N), post[:, 0], x[:, 0]]), y[:, 0], np.arange(N), N)
    return b[1], s[1]


def diary(d, which):
    """Within person effect of goals asked before ('pre') or after ('post') the trip."""
    y, x, lag, pre, post, r, k = d
    N, T = y.shape
    g = pre if which == 'pre' else post
    m = (g * k).sum(1) / np.maximum(k.sum(1), 1)
    pid = np.repeat(np.arange(N), T).reshape(N, T)
    M = np.broadcast_to(m[:, None], (N, T))
    b, s = fit(np.column_stack([np.ones(k.sum()), (g - M)[k], M[k], x[k], lag[k]]), y[k], pid[k], N)
    return b[1], s[1]


rng, out = np.random.default_rng(SEED), {'bias': {}}
sig = lambda q: abs(q[0] / q[1]) > 1.96
for w, (th, om) in {'A goals cause': (.4, 0.), 'B goals follow': (0., .8), 'C both': (.4, .8)}.items():
    res = {k: [] for k in ['survey_after', 'diary_after', 'diary_before']}
    for _ in range(R):
        d = sim(450, 28, th, om, .3, rng)
        res['survey_after'].append(survey(d))
        res['diary_after'].append(diary(d, 'post'))
        res['diary_before'].append(diary(d, 'pre'))
    out['bias'][w] = {k: dict(mean=round(float(np.mean([q[0] for q in v])), 3),
                              lo=round(float(np.percentile([q[0] for q in v], 2.5)), 3),
                              hi=round(float(np.percentile([q[0] for q in v], 97.5)), 3),
                              sig=round(float(np.mean([sig(q) for q in v])), 3)) for k, v in res.items()}
json.dump(out, open('goal_question_timing.json', 'w'), indent=1)
print(json.dumps(out, indent=1))
