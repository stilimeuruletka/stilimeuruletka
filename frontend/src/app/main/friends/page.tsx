"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "../../page.module.css";

type FriendItem = {
  tg_user_id: number;
  username: string | null;
  photo_url: string | null;
  created_at: string;
};

type TelegramSdkWindow = Window & {
  Telegram?: {
    WebApp?: { initData?: string; showAlert?: (message: string) => void };
  };
};

const CARD_IMAGES = ["/IMG_1368.PNG", "/IMG_1369.PNG", "/IMG_1370.PNG"];

function getBackendBase() {
  const raw = process.env.NEXT_PUBLIC_BACKEND_URL;
  return raw ? raw.replace(/\/+$/, "") : "";
}

function getInitData() {
  const w = window as TelegramSdkWindow;
  const initData = w.Telegram?.WebApp?.initData;
  return typeof initData === "string" && initData.length > 10 ? initData : null;
}

function getReferralLinkApiUrl() {
  const base = getBackendBase();
  return base ? `${base}/api/referral/link` : "/api/referral/link";
}

export default function FriendsPage() {
  const router = useRouter();
  const [friends, setFriends] = useState<FriendItem[]>([]);
  const [count, setCount] = useState<number | null>(null);

  const handleCopyReferral = async () => {
    const w = window as TelegramSdkWindow;
    const initData = getInitData();
    if (!initData || typeof window === "undefined") {
      w.Telegram?.WebApp?.showAlert?.("Не удалось получить ссылку");
      return;
    }

    let link: string | null = null;
    try {
      const res = await fetch(getReferralLinkApiUrl(), {
        headers: { "x-telegram-init-data": initData }
      });
      if (res.ok) {
        const json = (await res.json().catch(() => null)) as { link?: string } | null;
        link = typeof json?.link === "string" ? json.link : null;
      }
    } catch {
      link = null;
    }

    if (!link) {
      w.Telegram?.WebApp?.showAlert?.("Не удалось получить ссылку");
      return;
    }

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(link);
      }
      w.Telegram?.WebApp?.showAlert?.("Реферальная ссылка скопирована");
    } catch {
      w.Telegram?.WebApp?.showAlert?.("Не удалось скопировать ссылку");
    }
  };

  const load = useCallback(async () => {
    const initData = getInitData();
    if (!initData) {
      // ВРЕМЕННО: демо-друзья для предпросмотра (вернуть пустое состояние после показа)
      const demo: FriendItem[] = [
        { tg_user_id: 101, username: "stylny_drug", photo_url: null, created_at: "" },
        { tg_user_id: 102, username: "milana_style", photo_url: null, created_at: "" },
        { tg_user_id: 103, username: "ksenia_chic", photo_url: null, created_at: "" },
        { tg_user_id: 104, username: "alina_fashion", photo_url: null, created_at: "" },
        { tg_user_id: 105, username: null, photo_url: null, created_at: "" }
      ];
      setFriends(demo);
      setCount(demo.length);
      return;
    }

    const base = getBackendBase();
    const res = await fetch(`${base}/api/referrals`, {
      headers: { "x-telegram-init-data": initData }
    });
    if (!res.ok) {
      setFriends([]);
      setCount(0);
      return;
    }

    const json = (await res.json().catch(() => null)) as { count: number; friends: FriendItem[] } | null;
    if (!json) {
      setFriends([]);
      setCount(0);
      return;
    }
    setFriends(Array.isArray(json.friends) ? json.friends : []);
    setCount(typeof json.count === "number" ? json.count : null);
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(id);
  }, [load]);

  const totalText = useMemo(() => String(count ?? friends.length), [count, friends.length]);
  const showEmpty = (count ?? friends.length) === 0;

  return (
    <div className={styles.friendsListPage}>
      <div className={styles.friendsListFrame}>
        <div className={styles.friendsListBackground} aria-hidden="true">
          <Image src="/IMG_2234.PNG" alt="" fill className={styles.friendsListBackgroundImage} priority sizes="(max-width: 520px) 100vw, 520px" />
        </div>

        <div className={styles.friendsListHeader}>
          <Image src="/приглашенные.png" alt="Стильные друзья" fill className={styles.friendsListHeaderImage} priority sizes="(max-width: 520px) 100vw, 520px" />

          <button type="button" className={styles.friendsListBackButton} onClick={() => router.push("/main/friend")} aria-label="Назад">
            <Image src="/стрелканазад.PNG" alt="" width={52} height={26} className={styles.friendsListBackIcon} priority />
          </button>

          <div className={styles.friendsListCount} aria-label="Итого приглашённых">
            {totalText}
          </div>
        </div>

        <div className={styles.friendsListScroll}>
          {showEmpty && (
            <div className={styles.friendsListEmpty}>
              <div className={styles.friendsListEmptyTextBlock}>
                <p className={styles.friendsListEmptyText}>У вас нет приглашенных друзей.</p>
                <p className={styles.friendsListEmptyText}>Приглашай стильных друзей и</p>
                <p className={styles.friendsListEmptyText}>получай дополнительные</p>
                <p className={styles.friendsListEmptyText}>спины за каждого.</p>
              </div>
              <p className={styles.friendsListEmptyBonus}>1 друг — 1 дополнительный спин</p>
              <button type="button" className={styles.friendsListEmptyReferralBtn} onClick={handleCopyReferral} aria-label="Скопировать реферальную ссылку">
                <span className={styles.friendsListEmptyReferralLabel}>— РЕФЕРАЛЬНАЯ ССЫЛКА</span>
                <Image src="/рефссылка.PNG" alt="" width={64} height={64} className={styles.friendsListEmptyReferralIcon} />
              </button>
            </div>
          )}
          {friends.map((f, i) => (
            <div key={f.tg_user_id} className={styles.friendsListCard}>
              <Image src={CARD_IMAGES[i % CARD_IMAGES.length]} alt="" fill className={styles.friendsListCardImage} sizes="(max-width: 520px) 92vw, 520px" quality={90} />
              <div className={styles.friendsListCardName}>{f.username ? `@${f.username.replace(/^@/, "")}` : `tg:${f.tg_user_id}`}</div>
              <div className={styles.friendsListCardAvatar}>
                <img src={f.photo_url ?? "/IMG_2803.PNG"} alt="" width={1} height={1} draggable="false" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
