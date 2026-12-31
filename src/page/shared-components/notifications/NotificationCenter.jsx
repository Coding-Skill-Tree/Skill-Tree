import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpCircle, Bell, LockSlash, NavArrowRight, Trash, Trophy, Xmark } from "iconoir-react";
import { clearNotifications, getNotifications, markNotificationRead } from "../../../services/notifications.js";
import "./NotificationCenter.css";

const TYPE_ICONS = {
  skill_unlocked: LockSlash,
  achievement_earned: Trophy,
  level_up: ArrowUpCircle,
};

function formatNotificationDate(value, includeYear = false) {
  const date = new Date(value);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${includeYear ? `${date.getFullYear()}/` : ""}${month}/${day} ${hours}:${minutes}`;
}

export default function NotificationCenter() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedNotificationId, setSelectedNotificationId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState(null);
  const rootRef = useRef(null);
  const bellRef = useRef(null);
  const selectedButtonRef = useRef(null);
  const focusSelectedRef = useRef(false);
  const requestRef = useRef(0);
  const updatingRef = useRef(false);

  const selected = notifications.find((item) => item.id === selectedNotificationId);
  const SelectedIcon = selected ? TYPE_ICONS[selected.type] : null;

  const loadNotifications = useCallback(async () => {
    if (updatingRef.current) return;
    const request = ++requestRef.current;
    try {
      const data = await getNotifications();
      if (request !== requestRef.current) return;
      setNotifications(data.items);
      setUnreadCount(data.unreadCount);
      setSelectedNotificationId((id) => data.items.some((item) => item.id === id) ? id : null);
    } catch {
      if (request === requestRef.current) setError({ action: "load", message: "通知載入失敗，請重試。" });
    } finally {
      if (request === requestRef.current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadNotifications();
    });
    return () => {
      active = false;
      requestRef.current += 1;
    };
  }, [loadNotifications]);

  useEffect(() => {
    if (!isOpen) return undefined;
    function handlePointerDown(event) {
      if (!rootRef.current?.contains(event.target)) {
        setIsOpen(false);
        setSelectedNotificationId(null);
        setError(null);
      }
    }
    function handleKeyDown(event) {
      if (event.key !== "Escape") return;
      if (selectedNotificationId) {
        focusSelectedRef.current = true;
        setSelectedNotificationId(null);
      } else {
        setIsOpen(false);
        setError(null);
        bellRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, selectedNotificationId]);

  useEffect(() => {
    if (isOpen && !selectedNotificationId && focusSelectedRef.current) {
      focusSelectedRef.current = false;
      selectedButtonRef.current?.focus();
    }
  }, [isOpen, selectedNotificationId]);

  function toggleCenter() {
    if (isOpen) {
      setIsOpen(false);
      setSelectedNotificationId(null);
      setError(null);
      bellRef.current?.focus();
    } else {
      setIsOpen(true);
      if (!isLoading && !updatingRef.current) {
        setIsLoading(true);
        setError(null);
        loadNotifications();
      }
    }
  }

  async function openNotification(item, event) {
    if (updatingRef.current) return;
    if (event) selectedButtonRef.current = event.currentTarget;
    setSelectedNotificationId(item.id);
    setError(null);
    if (item.readAt !== null) return;

    updatingRef.current = true;
    setIsUpdating(true);
    setIsLoading(false);
    const request = ++requestRef.current;
    try {
      const data = await markNotificationRead(item.id);
      if (request !== requestRef.current) return;
      setNotifications((items) => items.map((entry) => entry.id === item.id ? { ...entry, readAt: data.readAt } : entry));
      setUnreadCount(data.unreadCount);
    } catch {
      if (request === requestRef.current) setError({ action: "read", message: "標記已讀失敗，請重試。" });
    } finally {
      updatingRef.current = false;
      if (request === requestRef.current) setIsUpdating(false);
    }
  }

  async function clearAll() {
    if (updatingRef.current || notifications.length === 0) return;
    updatingRef.current = true;
    setIsUpdating(true);
    setIsLoading(false);
    setError(null);
    const request = ++requestRef.current;
    let needsRefresh = false;
    try {
      const data = await clearNotifications();
      if (request !== requestRef.current) return;
      setNotifications([]);
      setSelectedNotificationId(null);
      setUnreadCount(data.unreadCount);
      needsRefresh = data.unreadCount !== 0;
    } catch {
      if (request === requestRef.current) setError({ action: "clear", message: "清除通知失敗，請重試。" });
    } finally {
      updatingRef.current = false;
      if (request === requestRef.current) setIsUpdating(false);
    }
    if (needsRefresh) {
      setIsLoading(true);
      loadNotifications();
    }
  }

  function closeDetail() {
    focusSelectedRef.current = true;
    setSelectedNotificationId(null);
  }

  function retry() {
    if (error?.action === "read" && selected) openNotification(selected);
    else if (error?.action === "clear") clearAll();
    else {
      setIsLoading(true);
      setError(null);
      loadNotifications();
    }
  }

  const errorMessage = error && (
    <div className="st-notification-error" role="alert">
      <span>{error.action === "read" && !selected ? "標記已讀失敗，請重新載入通知。" : error.message}</span>
      <button type="button" onClick={retry} disabled={isUpdating || isLoading}>
        {error.action === "read" && !selected ? "重新載入" : "重試"}
      </button>
    </div>
  );

  return (
    <div className="st-notification-center" ref={rootRef}>
      <button
        type="button"
        ref={bellRef}
        className="st-notification-bell"
        aria-label={`通知中心，${unreadCount} 則未讀`}
        aria-expanded={isOpen}
        aria-controls="st-notification-panels"
        onClick={toggleCenter}
      >
        <Bell width={24} height={24} strokeWidth={1.8} aria-hidden="true" />
        {unreadCount > 0 && <span className="st-notification-badge" aria-hidden="true">{unreadCount > 99 ? "99+" : unreadCount}</span>}
      </button>

      {isOpen && (
        <div id="st-notification-panels" className={`st-notification-panels${selected ? " has-detail" : ""}`} role="region" aria-label="通知中心">
          {selected && (
            <section className="st-notification-detail" aria-label="通知詳情">
              <div className="st-notification-panel-header">
                <h2>通知詳情</h2>
                <button type="button" className="st-notification-close" aria-label="關閉通知詳情" onClick={closeDetail}>
                  <Xmark width={22} height={22} aria-hidden="true" />
                </button>
              </div>
              <div className="st-notification-detail-body">
                <span className={`st-notification-detail-icon st-notification-type-${selected.type}`}>
                  <SelectedIcon width={40} height={40} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <h3>{selected.title}</h3>
                <p>{selected.message}</p>
                <time dateTime={selected.createdAt}>{formatNotificationDate(selected.createdAt, true)}</time>
                {error?.action === "read" && errorMessage}
              </div>
              <div className="st-notification-panel-footer">
                <button type="button" className="st-notification-done" onClick={closeDetail}>關閉訊息</button>
              </div>
            </section>
          )}

          <section className="st-notification-list" aria-label="通知列表">
            <div className="st-notification-panel-header">
              <h2>通知中心</h2>
              <span>{unreadCount} 則未讀</span>
            </div>
            {(error?.action !== "read" || !selected) && errorMessage}
            <div className="st-notification-items">
              {isLoading && <p className="st-notification-status" role="status">通知載入中…</p>}
              {!isLoading && !error && notifications.length === 0 && <p className="st-notification-status">目前沒有通知</p>}
              {notifications.map((item) => {
                const Icon = TYPE_ICONS[item.type];
                return (
                  <button
                    type="button"
                    key={item.id}
                    className={`st-notification-item st-notification-type-${item.type}${item.readAt === null ? " is-unread" : ""}${selectedNotificationId === item.id ? " is-selected" : ""}`}
                    aria-label={`${item.title}，${item.message}，${formatNotificationDate(item.createdAt)}`}
                    onClick={(event) => openNotification(item, event)}
                    disabled={isUpdating}
                  >
                    <span className="st-notification-item-icon"><Icon width={26} height={26} strokeWidth={1.9} aria-hidden="true" /></span>
                    <span className="st-notification-item-copy">
                      <strong>{item.title}</strong>
                      <span className="st-notification-preview">{item.message}</span>
                      <time dateTime={item.createdAt}>{formatNotificationDate(item.createdAt)}</time>
                    </span>
                    <span className="st-notification-item-end">
                      {item.readAt === null && <span className="st-notification-unread-dot" aria-hidden="true" />}
                      <NavArrowRight width={19} height={19} aria-hidden="true" />
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="st-notification-panel-footer">
              <button type="button" className="st-notification-clear" onClick={clearAll} disabled={isUpdating || notifications.length === 0}>
                <Trash width={18} height={18} aria-hidden="true" />全部清除
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
