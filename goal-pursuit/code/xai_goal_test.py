"""Do machine learning explanations separate a cause from a justification?
World A: goals cause travel. World B: goals only follow travel.
Requires numpy and scikit-learn. Shapley values are exact (interventional)."""
import itertools, json, math
import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import roc_auc_score

NAMES = ['travel time difference', 'previous choice', 'stated goal', 'irrelevant noise']

def data(theta, omega, rng, N=600, T=10):
    mu = .7*rng.normal(size=N); a = .4*mu + .9*rng.normal(size=N)
    g = mu[:, None] + .7*rng.normal(size=(N, T)); x = rng.normal(size=(N, T))
    y = np.zeros((N, T)); lag = np.zeros((N, T)); prev = (rng.random(N) < .5)*1.
    for t in range(T):
        lag[:, t] = prev
        y[:, t] = rng.random(N) < 1/(1+np.exp(-(a + theta*g[:, t] - .8*x[:, t] + .5*(prev-.5))))
        prev = y[:, t]
    pre = g + .4*rng.normal(size=(N, T))
    post = g + omega*(2*y-1)/2 + .4*rng.normal(size=(N, T))
    return x, lag, pre, post, rng.normal(size=(N, T)), y

def shapley(f, X, bg):
    n, p = X.shape; v = {}
    for S in itertools.chain.from_iterable(itertools.combinations(range(p), r) for r in range(p+1)):
        Z = np.repeat(bg[None], n, 0).reshape(-1, p).copy()
        for j in S: Z[:, j] = np.repeat(X[:, j], len(bg))
        v[S] = f(Z).reshape(n, -1).mean(1)
    P = np.zeros((n, p))
    for j in range(p):
        for S in v:
            if j not in S:
                w = math.factorial(len(S))*math.factorial(p-len(S)-1)/math.factorial(p)
                P[:, j] += w*(v[tuple(sorted(S+(j,)))] - v[S])
    return P

def model(s): return HistGradientBoostingClassifier(max_depth=3, learning_rate=.05, max_iter=150, random_state=s)

if __name__ == '__main__':
    out = {}
    for w, (th, om) in {'A goals cause': (.4, 0.), 'B goals follow': (0., .8)}.items():
        for when in ('before', 'after'):
            R = []
            for s in range(20):
                rng = np.random.default_rng(1000+s)
                x, lag, pre, post, z, y = data(th, om, rng); g = pre if when == 'before' else post
                tr, te = slice(0, 420), slice(420, 600)          # different people in training and test
                F = lambda sl: np.column_stack([q[sl].ravel() for q in (x, lag, g, z)])
                m = model(s).fit(F(tr), y[tr].ravel())
                m0 = model(s).fit(np.delete(F(tr), 2, 1), y[tr].ravel())
                Xt = F(te); yt = y[te].ravel()
                i = rng.choice(len(Xt), 200, False); b = rng.choice(4200, 60, False)
                P = shapley(lambda Z: m.predict_proba(Z)[:, 1], Xt[i], F(tr)[b])
                R.append(np.r_[np.abs(P).mean(0), roc_auc_score(yt, m.predict_proba(Xt)[:, 1]),
                               roc_auc_score(yt, m0.predict_proba(np.delete(Xt, 2, 1))[:, 1])])
            out[f'{w} | {when}'] = dict(zip(NAMES+['AUC with goal', 'AUC without goal'], np.array(R).mean(0).round(3).tolist()))
    print(json.dumps(out, indent=1))
