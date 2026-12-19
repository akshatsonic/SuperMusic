import { useEffect, useState } from 'react';
import { STORAGE_KEYS, sendRuntimeMessage } from '../../shared/store';
import type { UpdateInfo } from '../../shared/types';
import { hasPendingUpdate } from './versionCheck';

/**
 * Subscribes to cached GitHub release metadata and requests a lazy 12h check
 * on mount when the popup or in-page drawer opens.
 */
export function useUpdateInfo(): UpdateInfo | null {
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);

  useEffect(() => {
    if (typeof chrome === 'undefined' || !chrome.storage?.local) return;

    const currentVersion = chrome.runtime?.getManifest?.()?.version ?? '';

    const applyRaw = (raw: unknown) => {
      if (!raw || typeof raw !== 'object') {
        setUpdateInfo(null);
        return;
      }
      const parsed = raw as UpdateInfo;
      const merged: UpdateInfo = currentVersion
        ? { ...parsed, currentVersion }
        : parsed;
      setUpdateInfo(hasPendingUpdate(merged) ? merged : null);
    };

    chrome.storage.local.get([STORAGE_KEYS.UPDATE_INFO], (res) => {
      if (chrome.runtime?.lastError) return;
      applyRaw(res?.[STORAGE_KEYS.UPDATE_INFO]);
    });

    const onChanged = (
      changes: Record<string, chrome.storage.StorageChange>,
      areaName: string
    ) => {
      if (areaName !== 'local') return;
      const change = changes[STORAGE_KEYS.UPDATE_INFO];
      if (change) {
        applyRaw(change.newValue);
      }
    };

    chrome.storage.onChanged.addListener(onChanged);

    void sendRuntimeMessage<UpdateInfo | null>({ type: 'CHECK_FOR_UPDATE' }).then(
      (fresh) => {
        if (fresh) applyRaw(fresh);
      }
    );

    return () => {
      chrome.storage.onChanged.removeListener(onChanged);
    };
  }, []);

  return updateInfo;
}
