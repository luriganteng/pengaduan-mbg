"""Lapisan data tipis: Firestore bila ada kredensial, memori bila tidak (mode lokal/tes)."""
import copy
import json
import uuid
from collections import defaultdict
from datetime import datetime, timezone

from . import config

_EPOCH = datetime.min.replace(tzinfo=timezone.utc)


class BaseStore:
    def new_id(self) -> str:
        return uuid.uuid4().hex[:20]

    def _stream(self, col, where):
        raise NotImplementedError

    def query(self, col, where=None, order_by=None, desc=True, limit=None):
        # Filter kesamaan saja + urut di Python -> tidak butuh composite index Firestore.
        rows = list(self._stream(col, where or []))
        if order_by:
            rows.sort(key=lambda r: r.get(order_by) or _EPOCH, reverse=desc)
        return rows[:limit] if limit else rows


class MemoryStore(BaseStore):
    def __init__(self):
        self._d = defaultdict(dict)

    def get(self, col, id):
        d = self._d[col].get(id)
        return {**copy.deepcopy(d), "id": id} if d is not None else None

    def set(self, col, id, doc):
        self._d[col][id] = copy.deepcopy({k: v for k, v in doc.items() if k != "id"})

    def update(self, col, id, patch):
        self._d[col][id].update(copy.deepcopy(patch))

    def delete(self, col, id):
        self._d[col].pop(id, None)

    def _stream(self, col, where):
        for id, d in list(self._d[col].items()):
            if all(d.get(f) == v for f, v in where):
                yield {**copy.deepcopy(d), "id": id}


class FirestoreStore(BaseStore):
    def __init__(self, client):
        self.c = client

    def get(self, col, id):
        s = self.c.collection(col).document(id).get()
        return {**s.to_dict(), "id": s.id} if s.exists else None

    def set(self, col, id, doc):
        self.c.collection(col).document(id).set({k: v for k, v in doc.items() if k != "id"})

    def update(self, col, id, patch):
        self.c.collection(col).document(id).update(patch)

    def delete(self, col, id):
        self.c.collection(col).document(id).delete()

    def _stream(self, col, where):
        from google.cloud.firestore_v1.base_query import FieldFilter

        q = self.c.collection(col)
        for f, v in where:
            q = q.where(filter=FieldFilter(f, "==", v))
        for s in q.stream():
            yield {**s.to_dict(), "id": s.id}


def _init():
    if not config.USE_FIREBASE:
        return MemoryStore()
    import firebase_admin
    from firebase_admin import credentials, firestore

    src = config.FIREBASE_CREDENTIALS
    cred = credentials.Certificate(json.loads(src) if src.startswith("{") else src)
    firebase_admin.initialize_app(cred)
    return FirestoreStore(firestore.client())


store = _init()


def now():
    return datetime.now(timezone.utc)
