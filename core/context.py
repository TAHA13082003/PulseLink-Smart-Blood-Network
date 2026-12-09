from contextvars import ContextVar
current = ContextVar("actor", default="")
