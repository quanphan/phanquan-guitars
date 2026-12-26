import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import Button from "../../components/Button.jsx";
import { countryFlag } from "../../data/analyticsTrack.js";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import {
  getAnalyticsCountries,
  getAnalyticsCountryOptions,
  getAnalyticsOverview,
  getAnalyticsTimeline,
  getAnalyticsTopPages,
} from "../../services/analyticsService.js";

const PAGE_SIZE = 20;

function zonedToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function shiftDate(iso, days) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

function rangeForPreset(preset) {
  const to = zonedToday();
  if (preset === "7") return { from: shiftDate(to, -6), to };
  if (preset === "90") return { from: shiftDate(to, -89), to };
  if (preset === "365") return { from: shiftDate(to, -364), to };
  return { from: shiftDate(to, -29), to };
}

function TrafficChart({ items, t }) {
  const width = 640;
  const height = 220;
  const pad = 28;
  const max = Math.max(1, ...items.map((item) => Math.max(item.pageViews, item.uniqueVisitors)));
  const step = items.length > 1 ? (width - pad * 2) / (items.length - 1) : 0;
  const point = (value, index) => {
    const x = pad + index * step;
    const y = height - pad - (value / max) * (height - pad * 2);
    return `${x},${y}`;
  };
  const views = items.map((item, index) => point(item.pageViews, index)).join(" ");
  const visitors = items.map((item, index) => point(item.uniqueVisitors, index)).join(" ");

  if (!items.length) {
    return <p className="text-sm text-muted">{t("admin.analytics.empty")}</p>;
  }

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-56 w-full" role="img" aria-label={t("admin.analytics.chart")}>
        <polyline fill="none" stroke="#c6a15b" strokeWidth="2" points={views} />
        <polyline fill="none" stroke="#f4efe6" strokeWidth="2" points={visitors} />
      </svg>
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted">
        <span className="text-gold">{t("admin.analytics.pageViews")}</span>
        <span className="text-ivory">{t("admin.analytics.uniqueVisitors")}</span>
      </div>
    </div>
  );
}

function CountryBars({ items, t }) {
  const max = Math.max(1, ...items.map((item) => item.pageViews));
  if (!items.length) return <p className="text-sm text-muted">{t("admin.analytics.empty")}</p>;
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.countryCode}>
          <div className="mb-1 flex items-center justify-between gap-3 text-sm">
            <span className="text-ivory">
              {countryFlag(item.countryCode) ? `${countryFlag(item.countryCode)} ` : ""}
              {item.countryName}
            </span>
            <span className="text-muted">{item.pageViews}</span>
          </div>
          <div className="h-2 bg-white/10">
            <div className="h-2 bg-gold" style={{ width: `${(item.pageViews / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function AdminAnalytics() {
  const { t } = useLanguage();
  const { authorizedRequest, hasPermission } = useAuth();
  const canRead = hasPermission("analytics.read");
  const navigate = useNavigate();
  const [preset, setPreset] = useState("30");
  const [customFrom, setCustomFrom] = useState(rangeForPreset("30").from);
  const [customTo, setCustomTo] = useState(rangeForPreset("30").to);
  const [country, setCountry] = useState("");
  const [path, setPath] = useState("");
  const [interval, setInterval] = useState("");
  const [sort, setSort] = useState("pageViews");
  const [order, setOrder] = useState("desc");
  const [page, setPage] = useState(1);
  const [topLimit, setTopLimit] = useState(5);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [overview, setOverview] = useState(null);
  const [countries, setCountries] = useState({ items: [], totals: null });
  const [meta, setMeta] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [topCountries, setTopCountries] = useState([]);
  const [paths, setPaths] = useState([]);
  const [countryOptions, setCountryOptions] = useState([]);

  const range = useMemo(() => {
    if (preset === "custom") return { from: customFrom, to: customTo };
    return rangeForPreset(preset);
  }, [customFrom, customTo, preset]);

  const filters = useMemo(
    () => ({ from: range.from, to: range.to, country, path }),
    [country, path, range.from, range.to],
  );

  const load = useCallback(async () => {
    if (!canRead) {
      setError("FORBIDDEN");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const spanQuery = { from: range.from, to: range.to };
    const [overviewResult, countriesResult, timelineResult, topResult, pagesResult, optionsResult] = await Promise.all([
      getAnalyticsOverview(authorizedRequest, filters),
      getAnalyticsCountries(authorizedRequest, { ...filters, sort, order, page, limit: PAGE_SIZE }),
      getAnalyticsTimeline(authorizedRequest, { ...filters, interval: interval || undefined }),
      getAnalyticsCountries(authorizedRequest, { ...filters, sort: "pageViews", order: "desc", page: 1, limit: topLimit }),
      getAnalyticsTopPages(authorizedRequest, { ...spanQuery, limit: 50 }),
      getAnalyticsCountryOptions(authorizedRequest, spanQuery),
    ]);
    const failed = [overviewResult, countriesResult, timelineResult, topResult, pagesResult, optionsResult].find((item) => !item.ok);
    if (failed) {
      setError(failed.code);
      setLoading(false);
      if (failed.code === "UNAUTHORIZED") navigate("/admin/login?from=/admin/analytics", { replace: true });
      return;
    }
    setOverview(overviewResult.data);
    setCountries(countriesResult.data || { items: [], totals: null });
    setMeta(countriesResult.meta);
    setTimeline(timelineResult.data?.items || []);
    setTopCountries(topResult.data?.items || []);
    setPaths(pagesResult.data?.items || []);
    setCountryOptions(optionsResult.data?.items || []);
    setLoading(false);
  }, [authorizedRequest, canRead, filters, interval, navigate, order, page, path, range.from, range.to, sort, topLimit]);

  useEffect(() => {
    void load();
  }, [load]);

  function changeSort(nextSort) {
    setPage(1);
    if (sort === nextSort) setOrder((current) => (current === "desc" ? "asc" : "desc"));
    else {
      setSort(nextSort);
      setOrder("desc");
    }
  }

  const cards = [
    ["pageViews", overview?.pageViews],
    ["uniqueVisitors", overview?.uniqueVisitors],
    ["countries", overview?.countries],
    ["viewsToday", overview?.viewsToday],
  ];

  return (
    <section className="pb-24">
      <PageHeader
        eyebrow={t("admin.analytics.eyebrow")}
        title={t("admin.analytics.title")}
        description={t("admin.analytics.description")}
      />
      <div className="mx-auto mt-8 max-w-7xl space-y-8 px-6 lg:px-10">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <label className="text-[11px] uppercase tracking-[0.16em] text-gold">
            {t("admin.analytics.range")}
            <select
              className="mt-2 w-full border border-white/10 bg-ink px-3 py-2 text-sm normal-case tracking-normal text-ivory"
              value={preset}
              onChange={(event) => {
                const next = event.target.value;
                setPreset(next);
                setInterval(next === "365" ? "month" : "day");
                setPage(1);
              }}
            >
              <option value="7">{t("admin.analytics.last7")}</option>
              <option value="30">{t("admin.analytics.last30")}</option>
              <option value="90">{t("admin.analytics.last90")}</option>
              <option value="365">{t("admin.analytics.last12")}</option>
              <option value="custom">{t("admin.analytics.custom")}</option>
            </select>
          </label>
          {preset === "custom" ? (
            <>
              <label className="text-[11px] uppercase tracking-[0.16em] text-gold">
                {t("admin.analytics.from")}
                <input
                  type="date"
                  className="mt-2 w-full border border-white/10 bg-ink px-3 py-2 text-sm normal-case tracking-normal text-ivory"
                  value={customFrom}
                  onChange={(event) => {
                    setCustomFrom(event.target.value);
                    setPage(1);
                  }}
                />
              </label>
              <label className="text-[11px] uppercase tracking-[0.16em] text-gold">
                {t("admin.analytics.to")}
                <input
                  type="date"
                  className="mt-2 w-full border border-white/10 bg-ink px-3 py-2 text-sm normal-case tracking-normal text-ivory"
                  value={customTo}
                  onChange={(event) => {
                    setCustomTo(event.target.value);
                    setPage(1);
                  }}
                />
              </label>
            </>
          ) : null}
          <label className="text-[11px] uppercase tracking-[0.16em] text-gold">
            {t("admin.analytics.country")}
            <select
              className="mt-2 w-full border border-white/10 bg-ink px-3 py-2 text-sm normal-case tracking-normal text-ivory"
              value={country}
              onChange={(event) => {
                setCountry(event.target.value);
                setPage(1);
              }}
            >
              <option value="">{t("admin.analytics.allCountries")}</option>
              {countryOptions.map((item) => (
                <option key={item.countryCode} value={item.countryCode}>
                  {item.countryName}
                </option>
              ))}
            </select>
          </label>
          <label className="text-[11px] uppercase tracking-[0.16em] text-gold">
            {t("admin.analytics.path")}
            <select
              className="mt-2 w-full border border-white/10 bg-ink px-3 py-2 text-sm normal-case tracking-normal text-ivory"
              value={path}
              onChange={(event) => {
                setPath(event.target.value);
                setPage(1);
              }}
            >
              <option value="">{t("admin.analytics.allPages")}</option>
              {paths.map((item) => (
                <option key={item.path} value={item.path}>
                  {item.path}
                </option>
              ))}
            </select>
          </label>
        </div>

        {error ? <p className="text-sm text-gold">{t(`admin.analytics.errors.${error}`) === `admin.analytics.errors.${error}` ? t("admin.analytics.errors.failure") : t(`admin.analytics.errors.${error}`)}</p> : null}
        {loading ? <p className="text-sm text-muted">{t("admin.analytics.loading")}</p> : null}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map(([key, value]) => (
            <div key={key} className="border border-white/10 bg-ink px-4 py-5">
              <p className="text-[11px] uppercase tracking-[0.16em] text-gold">{t(`admin.analytics.${key}`)}</p>
              <p className="mt-3 font-display text-3xl text-ivory">{loading ? "—" : value ?? 0}</p>
            </div>
          ))}
        </div>

        <div className="border border-white/10 p-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl text-ivory">{t("admin.analytics.chart")}</h2>
            <div className="flex gap-2">
              <Button type="button" variant={interval === "day" || !interval ? "gold" : "outline"} onClick={() => setInterval("day")}>
                {t("admin.analytics.byDay")}
              </Button>
              <Button type="button" variant={interval === "month" ? "gold" : "outline"} onClick={() => setInterval("month")}>
                {t("admin.analytics.byMonth")}
              </Button>
            </div>
          </div>
          <TrafficChart items={timeline} t={t} />
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)]">
          <div className="overflow-x-auto border border-white/10">
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <h2 className="font-display text-2xl text-ivory">{t("admin.analytics.byCountry")}</h2>
            </div>
            <table className="min-w-full text-left text-sm">
              <thead className="text-[11px] uppercase tracking-[0.14em] text-gold">
                <tr>
                  <th className="px-4 py-3">{t("admin.analytics.country")}</th>
                  <th className="px-4 py-3">
                    <button type="button" onClick={() => changeSort("visitors")}>{t("admin.analytics.visitors")}</button>
                  </th>
                  <th className="px-4 py-3">
                    <button type="button" onClick={() => changeSort("pageViews")}>{t("admin.analytics.pageViews")}</button>
                  </th>
                  <th className="px-4 py-3">{t("admin.analytics.percentage")}</th>
                </tr>
              </thead>
              <tbody>
                {(countries.items || []).map((item) => (
                  <tr key={item.countryCode} className="border-t border-white/10 text-ivory">
                    <td className="px-4 py-3">
                      {countryFlag(item.countryCode) ? `${countryFlag(item.countryCode)} ` : ""}
                      {item.countryName}
                    </td>
                    <td className="px-4 py-3">{item.visitors}</td>
                    <td className="px-4 py-3">{item.pageViews}</td>
                    <td className="px-4 py-3">{item.percentage}%</td>
                  </tr>
                ))}
                {countries.totals ? (
                  <tr className="border-t border-gold/40 text-gold">
                    <td className="px-4 py-3">{t("admin.analytics.total")}</td>
                    <td className="px-4 py-3">{countries.totals.visitors}</td>
                    <td className="px-4 py-3">{countries.totals.pageViews}</td>
                    <td className="px-4 py-3">{countries.totals.percentage}%</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
            {meta && meta.totalPages > 1 ? (
              <div className="flex items-center justify-between px-4 py-3">
                <Button type="button" variant="outline" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>
                  {t("admin.analytics.prev")}
                </Button>
                <span className="text-xs text-muted">{page} / {meta.totalPages}</span>
                <Button type="button" variant="outline" disabled={page >= meta.totalPages} onClick={() => setPage((current) => current + 1)}>
                  {t("admin.analytics.next")}
                </Button>
              </div>
            ) : null}
          </div>

          <div className="border border-white/10 p-4">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="font-display text-2xl text-ivory">{t("admin.analytics.topCountries")}</h2>
              <select
                className="border border-white/10 bg-ink px-2 py-1 text-sm text-ivory"
                value={topLimit}
                onChange={(event) => setTopLimit(Number(event.target.value))}
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
              </select>
            </div>
            <CountryBars items={topCountries} t={t} />
          </div>
        </div>
      </div>
    </section>
  );
}
