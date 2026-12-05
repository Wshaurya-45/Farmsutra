import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Bot,
  Sprout,
  LayoutDashboard,
  ShoppingBag,
  ClipboardList,
  Plus,
  TrendingUp,
  IndianRupee,
  Wheat,
  Truck,
  CheckCircle2,
  ArrowRight,
  Trash2,
  Menu,
  X,
  Leaf,
  ShieldCheck,
  Calculator,
  History,
  LoaderCircle,
  MessageCircle,
  Send,
  Sparkles,
  Languages,
} from "lucide-react";
import "./App.css";
import { getLanguage, supportedLanguages, translate } from "./translations.js";

const initialOffers = [
  {
    id: 1,
    name: "Local Buyer A",
    price: 2200,
    transport: 800,
    deductions: 200,
  },
  {
    id: 2,
    name: "Grain Traders B",
    price: 2300,
    transport: 2000,
    deductions: 500,
  },
];

const formatMoney = (amount, locale = "en-IN") =>
  new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

const cropTranslationKeys = {
  Wheat: "wheat",
  Rice: "rice",
  Maize: "maize",
  Mustard: "mustard",
  Potato: "potato",
  Onion: "onion",
  Other: "other",
};

function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [language, setLanguage] = useState(() => {
    try {
      const savedLanguage = localStorage.getItem("farmsutra_language");
      return supportedLanguages.some((item) => item.code === savedLanguage)
        ? savedLanguage
        : "en";
    } catch {
      return "en";
    }
  });

  const [crop, setCrop] = useState("Wheat");
  const [quantity, setQuantity] = useState("20");
  const [offers, setOffers] = useState(initialOffers);

  const [buyerName, setBuyerName] = useState("");
  const [buyerPrice, setBuyerPrice] = useState("");
  const [buyerTransport, setBuyerTransport] = useState("");
  const [buyerDeductions, setBuyerDeductions] = useState("");
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantInput, setAssistantInput] = useState("");
  const [assistantLoading, setAssistantLoading] = useState(false);
  const [assistantError, setAssistantError] = useState("");
  const [assistantMessages, setAssistantMessages] = useState([
    {
      role: "assistant",
      text: translate(language, "assistantGreeting"),
    },
  ]);
  const assistantEndRef = useRef(null);

  const [records, setRecords] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("farmsutra_records")) || [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("farmsutra_records", JSON.stringify(records));
  }, [records]);

  useEffect(() => {
    localStorage.setItem("farmsutra_language", language);
  }, [language]);

  useEffect(() => {
    setAssistantMessages((previous) =>
      previous.length === 1 && previous[0].role === "assistant"
        ? [{ role: "assistant", text: translate(language, "assistantGreeting") }]
        : previous
    );
  }, [language]);

  const locale = getLanguage(language).locale;
  const t = (key) => translate(language, key);
  const formatNumber = (value) => new Intl.NumberFormat(locale).format(value);
  const formatLocalizedMoney = (value) => formatMoney(value, locale);
  const localizedCrop = (cropName) =>
    translate(language, cropTranslationKeys[cropName] || "other");

  useEffect(() => {
    if (assistantOpen) {
      assistantEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [assistantMessages, assistantLoading, assistantOpen]);

  const calculatedOffers = useMemo(() => {
    const q = Math.max(0, Number(quantity) || 0);

    return offers
      .map((offer) => {
        const gross = q * Number(offer.price);
        const expenses =
          Number(offer.transport) + Number(offer.deductions);

        return {
          ...offer,
          gross,
          expenses,
          net: gross - expenses,
        };
      })
      .sort((a, b) => b.net - a.net);
  }, [offers, quantity]);

  const bestOffer = calculatedOffers[0];
  const secondOffer = calculatedOffers[1];

  const totalRecords = records.length;

  const totalEarnings = records.reduce(
    (sum, record) => sum + record.net,
    0
  );

  function addOffer(event) {
    event.preventDefault();

    if (!buyerName.trim() || buyerPrice === "") {
      alert(t("invalidBuyer"));
      return;
    }

    const newOffer = {
      id: Date.now(),
      name: buyerName.trim(),
      price: Math.max(0, Number(buyerPrice)),
      transport: Math.max(0, Number(buyerTransport) || 0),
      deductions: Math.max(0, Number(buyerDeductions) || 0),
    };

    setOffers((previous) => [...previous, newOffer]);

    setBuyerName("");
    setBuyerPrice("");
    setBuyerTransport("");
    setBuyerDeductions("");
  }

  function removeOffer(id) {
    setOffers((previous) =>
      previous.filter((offer) => offer.id !== id)
    );
  }

  function saveRecord() {
    if (!bestOffer || Number(quantity) <= 0) {
      alert(t("invalidQuantity"));
      return;
    }

    const record = {
      id: Date.now(),
      crop,
      quantity: Number(quantity),
      buyer: bestOffer.name,
      price: bestOffer.price,
      net: bestOffer.net,
      date: new Date().toLocaleDateString(locale),
    };

    setRecords((previous) => [record, ...previous]);

    alert(t("recordSaved"));
  }

  function resetOffers() {
    setOffers([]);
  }

  function deleteRecord(id) {
    setRecords((previous) =>
      previous.filter((record) => record.id !== id)
    );
  }

  function navigate(tab) {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  }

  async function sendAssistantMessage(event) {
    event.preventDefault();
    const message = assistantInput.trim();
    if (!message || assistantLoading) return;

    const history = assistantMessages
      .map((item) => ({
        role: item.role === "assistant" ? "model" : "user",
        text: item.text,
      }))
      .slice(-10);

    setAssistantMessages((previous) => [
      ...previous,
      { role: "user", text: message },
    ]);
    setAssistantInput("");
    setAssistantError("");
    setAssistantLoading(true);

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          language,
          history,
          context: {
            crop,
            quantity: Number(quantity) || 0,
            offers: calculatedOffers.map((offer) => ({
              name: offer.name,
              price: offer.price,
              transport: offer.transport,
              deductions: offer.deductions,
              net: offer.net,
            })),
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "The assistant request failed.");
      }
      if (typeof data.reply !== "string" || !data.reply.trim()) {
        throw new Error("The assistant returned an empty response.");
      }

      setAssistantMessages((previous) => [
        ...previous,
        { role: "assistant", text: data.reply },
      ]);
    } catch (error) {
      setAssistantError(
        error instanceof Error ? error.message : "The assistant request failed."
      );
    } finally {
      setAssistantLoading(false);
    }
  }

  return (
    <div className="app-shell">
      {/* SIDEBAR */}
      <aside className={`sidebar ${mobileMenuOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <Sprout size={25} />
          </div>

          <div>
            <h2>FARMSUTRA</h2>
            <span>{t("farmingIntelligence")}</span>
          </div>

          <button
            className="close-menu"
            onClick={() => setMobileMenuOpen(false)}
            aria-label={t("closeMenu")}
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-label">{t("workspace")}</div>

        <nav className="navigation">
          <button
            className={activeTab === "dashboard" ? "nav-item active" : "nav-item"}
            onClick={() => navigate("dashboard")}
          >
            <LayoutDashboard size={19} />
            <span>{t("dashboard")}</span>
          </button>

          <button
            className={activeTab === "selling" ? "nav-item active" : "nav-item"}
            onClick={() => navigate("selling")}
          >
            <ShoppingBag size={19} />
            <span>{t("sellHarvest")}</span>
          </button>

          <button
            className={activeTab === "passport" ? "nav-item active" : "nav-item"}
            onClick={() => navigate("passport")}
          >
            <ClipboardList size={19} />
            <span>{t("farmPassport")}</span>
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">
              <Leaf size={20} />
            </div>
            <h4>{t("smartFarmingTitle")}</h4>
            <p>{t("smartFarmingBody")}</p>
          </div>

          <div className="sidebar-footer">
            <ShieldCheck size={16} />
            <span>{t("recordsOnDevice")}</span>
          </div>
        </div>
      </aside>

      {mobileMenuOpen && (
        <div
          className="mobile-overlay"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* MAIN CONTENT */}
      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="menu-button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={t("openMenu")}
            >
              <Menu size={22} />
            </button>

            <div>
              <span className="topbar-eyebrow">{t("farmerSpace")}</span>
              <h1>
                {activeTab === "dashboard"
                  ? t("dashboard")
                  : activeTab === "selling"
                  ? t("sellHarvest")
                  : t("farmPassport")}
              </h1>
            </div>
          </div>

          <div className="topbar-right">
            <label className="language-control">
              <Languages size={16} aria-hidden="true" />
              <span className="visually-hidden">{t("language")}</span>
              <select
                aria-label={t("language")}
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
              >
                {supportedLanguages.map((item) => (
                  <option key={item.code} value={item.code}>{item.label}</option>
                ))}
              </select>
            </label>
            <div className="online-indicator">
              <span />
              {t("localMode")}
            </div>

            <div className="profile-avatar">F</div>
          </div>
        </header>

        {/* DASHBOARD PAGE */}
        {activeTab === "dashboard" && (
          <div className="page-content">
            <section className="welcome-section">
              <div>
                <span className="section-kicker">{t("welcomeKicker")}</span>
                <h2>{t("welcomeDashboard")}</h2>
                <p>{t("dashboardIntro")}</p>
              </div>

              <button
                className="primary-button"
                onClick={() => navigate("selling")}
              >
                {t("compareBuyers")} <ArrowRight size={17} />
              </button>
            </section>

            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-top">
                  <span>{t("bestEstimatedProceeds")}</span>
                  <div className="stat-icon green">
                    <IndianRupee size={20} />
                  </div>
                </div>

                <h3>{bestOffer ? formatLocalizedMoney(bestOffer.net) : "₹0"}</h3>
                <p>{t("basedOnHarvestOffers")}</p>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>{t("buyerOffers")}</span>
                  <div className="stat-icon blue">
                    <ShoppingBag size={20} />
                  </div>
                </div>

                <h3>{formatNumber(offers.length)}</h3>
                <p>{t("offersAvailable")}</p>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>{t("savedRecords")}</span>
                  <div className="stat-icon orange">
                    <History size={20} />
                  </div>
                </div>

                <h3>{formatNumber(totalRecords)}</h3>
                <p>{t("savedTransactionsDesc")}</p>
              </div>
            </section>

            <section className="dashboard-grid">
              <div className="panel harvest-panel">
                <div className="panel-heading">
                  <div>
                    <span className="section-kicker">{t("harvestOverview")}</span>
                    <h3>{t("currentHarvest")}</h3>
                  </div>

                  <div className="panel-icon">
                    <Wheat size={22} />
                  </div>
                </div>

                <div className="harvest-info">
                  <div>
                    <span className="info-label">{t("selectedCrop")}</span>
                    <h2>{localizedCrop(crop)}</h2>
                  </div>

                  <div>
                    <span className="info-label">{t("harvestQuantity")}</span>
                    <h2>{formatNumber(Number(quantity) || 0)} <small>{t("quintals")}</small></h2>
                  </div>
                </div>

                <div className="harvest-note">
                  <Calculator size={17} />
                  <span>
                    {t("proceedsAfterDeductions")}
                  </span>
                </div>

                <button
                  className="secondary-button full-button"
                  onClick={() => navigate("selling")}
                >
                  {t("updateHarvest")} <ArrowRight size={16} />
                </button>
              </div>

              <div className="panel recommendation-panel">
                <div className="panel-heading">
                  <div>
                    <span className="section-kicker">{t("sellingInsight")}</span>
                    <h3>{t("bestAvailableOffer")}</h3>
                  </div>

                  <div className="panel-icon success">
                    <TrendingUp size={22} />
                  </div>
                </div>

                {bestOffer ? (
                  <>
                    <div className="recommendation-buyer">
                      <div className="buyer-avatar">
                        {bestOffer.name.charAt(0).toUpperCase()}
                      </div>

                      <div>
                        <h4>{bestOffer.name}</h4>
                        <span>{t("highestNetProceeds")}</span>
                      </div>
                    </div>

                    <div className="recommendation-amount">
                      {formatLocalizedMoney(bestOffer.net)}
                    </div>

                    <p className="recommendation-caption">
                      {t("afterListedExpenses")}
                    </p>
                  </>
                ) : (
                  <p className="empty-text">
                    {t("addBuyerOffersHint")}
                  </p>
                )}

                <button
                  className="secondary-button full-button"
                  onClick={() => navigate("selling")}
                >
                  {t("viewComparison")} <ArrowRight size={16} />
                </button>
              </div>
            </section>

            <section className="panel recent-panel">
              <div className="panel-heading">
                <div>
                  <span className="section-kicker">{t("yourActivity")}</span>
                  <h3>{t("recentSellingRecords")}</h3>
                </div>

                <button
                  className="text-button"
                  onClick={() => navigate("passport")}
                >
                  {t("viewAll")} <ArrowRight size={15} />
                </button>
              </div>

              {records.length > 0 ? (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>{t("crop")}</th>
                        <th>{t("buyer")}</th>
                        <th>{t("quantity")}</th>
                        <th>{t("netProceeds")}</th>
                        <th>{t("date")}</th>
                      </tr>
                    </thead>

                    <tbody>
                      {records.slice(0, 4).map((record) => (
                        <tr key={record.id}>
                          <td>{localizedCrop(record.crop)}</td>
                          <td>{record.buyer}</td>
                          <td>{formatNumber(record.quantity)} {t("quintals")}</td>
                          <td className="money-cell">
                            {formatLocalizedMoney(record.net)}
                          </td>
                          <td>{record.date}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-state">
                  <ClipboardList size={30} />
                  <h4>{t("noSellingRecords")}</h4>
                  <p>
                    {t("savedTransactionsAppear")}
                  </p>
                </div>
              )}
            </section>
          </div>
        )}

        {/* SELLING PAGE */}
        {activeTab === "selling" && (
          <div className="page-content">
            <section className="welcome-section">
              <div>
                <span className="section-kicker">{t("sellingKicker")}</span>
                <h2>{t("harvestWorth")}</h2>
                <p>{t("compareActualEarnings")}</p>
              </div>
            </section>

            <section className="panel input-panel">
              <div className="panel-heading">
                <div>
                  <span className="section-kicker">{t("step")} 01</span>
                  <h3>{t("enterHarvestDetails")}</h3>
                </div>

                <div className="panel-icon">
                  <Wheat size={22} />
                </div>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="crop">{t("selectCrop")}</label>
                  <select
                    id="crop"
                    value={crop}
                    onChange={(event) => setCrop(event.target.value)}
                  >
                    <option value="Wheat">{t("wheat")}</option>
                    <option value="Rice">{t("rice")}</option>
                    <option value="Maize">{t("maize")}</option>
                    <option value="Mustard">{t("mustard")}</option>
                    <option value="Potato">{t("potato")}</option>
                    <option value="Onion">{t("onion")}</option>
                    <option value="Other">{t("other")}</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="quantity">{t("harvestQuantityLabel")}</label>
                  <input
                    id="quantity"
                    type="number"
                    min="0"
                    step="0.1"
                    value={quantity}
                    onChange={(event) => setQuantity(event.target.value)}
                    placeholder={t("enterQuantity")}
                  />
                </div>
              </div>
            </section>

            <section className="panel input-panel">
              <div className="panel-heading">
                <div>
                  <span className="section-kicker">{t("step")} 02</span>
                  <h3>{t("addBuyerOffers")}</h3>
                  <p className="panel-description">
                    {t("buyerDetailsHint")}
                  </p>
                </div>

                <div className="panel-icon">
                  <ShoppingBag size={22} />
                </div>
              </div>

              <form onSubmit={addOffer}>
                <div className="form-grid">
                  <div className="form-group">
                    <label htmlFor="buyerName">{t("buyerName")}</label>
                    <input
                      id="buyerName"
                      value={buyerName}
                      onChange={(event) => setBuyerName(event.target.value)}
                      placeholder={t("localGrainBuyerPlaceholder")}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="buyerPrice">
                      {t("pricePerQuintal")}
                    </label>
                    <input
                      id="buyerPrice"
                      type="number"
                      min="0"
                      value={buyerPrice}
                      onChange={(event) => setBuyerPrice(event.target.value)}
                      placeholder={t("pricePlaceholder")}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="buyerTransport">
                      {t("transportCost")}
                    </label>
                    <input
                      id="buyerTransport"
                      type="number"
                      min="0"
                      value={buyerTransport}
                      onChange={(event) =>
                        setBuyerTransport(event.target.value)
                      }
                      placeholder={t("transportPlaceholder")}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="buyerDeductions">
                      {t("otherDeductions")}
                    </label>
                    <input
                      id="buyerDeductions"
                      type="number"
                      min="0"
                      value={buyerDeductions}
                      onChange={(event) =>
                        setBuyerDeductions(event.target.value)
                      }
                      placeholder={t("deductionsPlaceholder")}
                    />
                  </div>
                </div>

                <button type="submit" className="primary-button add-button">
                  <Plus size={17} /> {t("addBuyerOffer")}
                </button>
              </form>
            </section>

            <section className="panel comparison-panel">
              <div className="panel-heading">
                <div>
                  <span className="section-kicker">{t("step")} 03</span>
                  <h3>{t("buyerComparison")}</h3>
                  <p className="panel-description">
                    {t("rankedNetProceeds")}
                  </p>
                </div>

                <button className="text-button" onClick={resetOffers}>
                  {t("clearOffers")}
                </button>
              </div>

              {calculatedOffers.length > 0 ? (
                <div className="offer-list">
                  {calculatedOffers.map((offer, index) => (
                    <div
                      className={`offer-card ${
                        index === 0 ? "best-offer" : ""
                      }`}
                      key={offer.id}
                    >
                      <div className="offer-main">
                        <div className="buyer-avatar">
                          {offer.name.charAt(0).toUpperCase()}
                        </div>

                        <div className="offer-name">
                          <div className="offer-title-row">
                            <h4>{offer.name}</h4>
                            {index === 0 && (
                              <span className="best-tag">
                                <CheckCircle2 size={13} /> {t("bestNetOffer")}
                              </span>
                            )}
                          </div>

                          <span>
                            {formatLocalizedMoney(offer.price)} {t("perQuintal")}
                          </span>
                        </div>
                      </div>

                      <div className="offer-details">
                        <div>
                          <span>{t("grossAmount")}</span>
                          <strong>{formatLocalizedMoney(offer.gross)}</strong>
                        </div>

                        <div>
                          <span>{t("transport")}</span>
                          <strong>{formatLocalizedMoney(offer.transport)}</strong>
                        </div>

                        <div>
                          <span>{t("otherDeductions")}</span>
                          <strong>{formatLocalizedMoney(offer.deductions)}</strong>
                        </div>
                      </div>

                      <div className="offer-net">
                        <span>{t("estimatedNetProceeds")}</span>
                        <strong>{formatLocalizedMoney(offer.net)}</strong>
                      </div>

                      <button
                        className="delete-offer"
                        onClick={() => removeOffer(offer.id)}
                        title={t("removeOffer")}
                        aria-label={`${t("removeOffer")}: ${offer.name}`}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <ShoppingBag size={30} />
                  <h4>{t("noOffersTitle")}</h4>
                  <p>{t("addOfferPrompt")}</p>
                </div>
              )}

              {bestOffer && (
                <div className="result-box">
                  <div className="result-heading">
                    <div className="result-icon">
                      <TrendingUp size={22} />
                    </div>

                    <div>
                      <span className="section-kicker">{t("bestCalculatedOption")}</span>
                      <h3>{bestOffer.name}</h3>
                    </div>
                  </div>

                  <div className="result-amount">
                    {formatLocalizedMoney(bestOffer.net)}
                  </div>

                  <p>
                    {t("bestBuyerSummary")}
                  </p>

                  {secondOffer && (
                    <div className="difference-note">
                      <CheckCircle2 size={17} />
                      {t("moreThanNext").replace(
                        "{amount}",
                        formatLocalizedMoney(bestOffer.net - secondOffer.net)
                      )}
                    </div>
                  )}

                  <button
                    className="primary-button save-button"
                    onClick={saveRecord}
                  >
                    <ClipboardList size={17} /> {t("saveToPassport")}
                  </button>
                </div>
              )}
            </section>

            <div className="notice">
              <ShieldCheck size={18} />
              <p>
                <strong>{t("important")}</strong> {t("offerNotice")}
              </p>
            </div>
          </div>
        )}

        {/* FARM PASSPORT PAGE */}
        {activeTab === "passport" && (
          <div className="page-content">
            <section className="welcome-section">
              <div>
                <span className="section-kicker">{t("yourFarmRecord")}</span>
                <h2>{t("farmPassport")}</h2>
                <p>{t("simpleSellingRecord")}</p>
              </div>

              <div className="passport-icon">
                <ClipboardList size={30} />
              </div>
            </section>

            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-top">
                  <span>{t("savedTransactions")}</span>
                  <div className="stat-icon blue">
                    <History size={20} />
                  </div>
                </div>
                <h3>{formatNumber(totalRecords)}</h3>
                <p>{t("totalSavedSellingRecords")}</p>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>{t("totalRecordedProceeds")}</span>
                  <div className="stat-icon green">
                    <IndianRupee size={20} />
                  </div>
                </div>
                <h3>{formatLocalizedMoney(totalEarnings)}</h3>
                <p>{t("sumSavedNetProceeds")}</p>
              </div>
            </section>

            <section className="panel passport-panel">
              <div className="panel-heading">
                <div>
                  <span className="section-kicker">{t("transactionHistory")}</span>
                  <h3>{t("yourSellingRecords")}</h3>
                </div>
              </div>

              {records.length > 0 ? (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>{t("crop")}</th>
                        <th>{t("quantity")}</th>
                        <th>{t("buyer")}</th>
                        <th>{t("pricePerQtl")}</th>
                        <th>{t("netProceeds")}</th>
                        <th>{t("date")}</th>
                        <th>{t("action")}</th>
                      </tr>
                    </thead>

                    <tbody>
                      {records.map((record) => (
                        <tr key={record.id}>
                          <td>{localizedCrop(record.crop)}</td>
                          <td>{formatNumber(record.quantity)} {t("quintals")}</td>
                          <td>{record.buyer}</td>
                          <td>{formatLocalizedMoney(record.price)}</td>
                          <td className="money-cell">
                            {formatLocalizedMoney(record.net)}
                          </td>
                          <td>{record.date}</td>
                          <td>
                            <button
                              className="delete-record"
                              onClick={() => deleteRecord(record.id)}
                              aria-label={t("deleteRecord")}
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-state">
                  <ClipboardList size={34} />
                  <h4>{t("passportWaiting")}</h4>
                  <p>
                    {t("saveFirstDecision")}
                  </p>

                  <button
                    className="primary-button"
                    onClick={() => navigate("selling")}
                  >
                    {t("startComparison")} <ArrowRight size={16} />
                  </button>
                </div>
              )}
            </section>

            <div className="notice">
              <ShieldCheck size={18} />
              <p>
                {t("passportLocalOnly")}
              </p>
            </div>
          </div>
        )}

        <footer className="app-footer">
          <div className="footer-brand">
            <Sprout size={17} />
            FARMSUTRA
          </div>
          <span>{t("footerSlogan")}</span>
        </footer>

        <div className="assistant-widget">
          {assistantOpen && (
            <section
              className="assistant-panel"
              role="dialog"
              aria-labelledby="assistant-title"
              aria-modal="false"
            >
              <header className="assistant-header">
                <div className="assistant-title">
                  <div className="assistant-avatar">
                    <Bot size={21} />
                  </div>
                  <div>
                    <h2 id="assistant-title">{t("assistant")}</h2>
                    <span><Sparkles size={12} /> {t("poweredByGemini")}</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="assistant-close"
                  onClick={() => setAssistantOpen(false)}
                  aria-label={t("closeAssistant")}
                >
                  <X size={19} />
                </button>
              </header>

              <div className="assistant-messages" aria-live="polite">
                {assistantMessages.map((item, index) => (
                  <div
                    className={`assistant-message ${item.role === "user" ? "user" : "model"}`}
                    key={`${item.role}-${index}`}
                  >
                    {item.text}
                  </div>
                ))}
                {assistantLoading && (
                  <div className="assistant-thinking">
                    <LoaderCircle size={15} className="assistant-spinner" />
                    {t("thinking")}
                  </div>
                )}
                <div ref={assistantEndRef} />
              </div>

              <p className="assistant-disclaimer">
                {t("assistantPrivacy")}
              </p>

              {assistantError && (
                <p className="assistant-error" role="alert">{assistantError}</p>
              )}

              <form className="assistant-form" onSubmit={sendAssistantMessage}>
                <input
                  aria-label={t("askAssistant")}
                  value={assistantInput}
                  onChange={(event) => setAssistantInput(event.target.value)}
                  placeholder={t("askAboutHarvest")}
                  maxLength={1200}
                  disabled={assistantLoading}
                />
                <button
                  type="submit"
                  aria-label={t("sendMessage")}
                  disabled={assistantLoading || !assistantInput.trim()}
                >
                  {assistantLoading ? (
                    <LoaderCircle size={18} className="assistant-spinner" />
                  ) : (
                    <Send size={18} />
                  )}
                </button>
              </form>
            </section>
          )}

          <button
            type="button"
            className="assistant-launcher"
            onClick={() => setAssistantOpen((open) => !open)}
            aria-label={assistantOpen ? t("closeAssistant") : t("askAssistant")}
            aria-expanded={assistantOpen}
          >
            {assistantOpen ? <X size={22} /> : <MessageCircle size={22} />}
          </button>
        </div>
      </main>
    </div>
  );
}

export default App;
