import { useEffect, useRef, useState } from 'react';

export function useTaskData({ api, filters }) {
  const [snapshot, setSnapshot] = useState({ tasks: [], categories: [], meta: { total: 0 } });
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [mutationError, setMutationError] = useState(null);
  const [pending, setPending] = useState(false);
  const [revision, setRevision] = useState(0);
  const mountedRef = useRef(true);
  const mutationRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      mutationRef.current?.controller.abort();
    };
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setStatus('loading');
    setError(null);

    api.loadInitialData(
      { q: filters.q, completed: filters.completed, priority: filters.priority, categoryId: filters.categoryId },
      { signal: controller.signal },
    ).then(result => {
      if (!active) return;
      setSnapshot(result);
      setStatus('ready');
    }).catch(reason => {
      if (!active || controller.signal.aborted) return;
      setError(reason);
      setStatus('error');
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [api, filters.q, filters.completed, filters.priority, filters.categoryId, revision]);

  async function mutate(operation) {
    if (!mountedRef.current || mutationRef.current) return false;
    const controller = new AbortController();
    const current = { controller };
    mutationRef.current = current;
    setPending(true);
    setMutationError(null);

    try {
      await operation(controller.signal);
      if (!mountedRef.current || mutationRef.current !== current) return false;
      setRevision(value => value + 1);
      return true;
    } catch (reason) {
      if (mountedRef.current && mutationRef.current === current && !controller.signal.aborted) {
        setMutationError(reason);
      }
      return false;
    } finally {
      if (mutationRef.current === current) mutationRef.current = null;
      if (mountedRef.current) setPending(false);
    }
  }

  return {
    snapshot,
    status,
    error,
    mutationError,
    pending,
    refresh() {
      if (mountedRef.current) setRevision(value => value + 1);
    },
    saveTask(id, value) {
      return mutate(signal => id === null
        ? api.createTask(value, { signal })
        : api.updateTask(id, value, { signal }));
    },
    toggleTask(task) {
      return mutate(signal => api.setTaskCompleted(task.id, !task.completed, { signal }));
    },
    deleteTask(id) {
      return mutate(signal => api.deleteTask(id, { signal }));
    },
    resetData() {
      return mutate(signal => api.resetDemoData({ signal }));
    },
  };
}
