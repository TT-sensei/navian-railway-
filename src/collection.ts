import { sound } from './audio';
import {
  ALL_BADGES,
  BadgeCatalogItem,
  computeCollectionStats,
  getNavianUnlockHint,
  getTrainColorCategory,
  isRareNavian,
} from './data/collection';
import { getMissionById, getMissionProgress } from './data/missions';
import {
  getNavianById,
  getNavianForm,
  getStationSprite,
  getTrainColor,
  NAVIAN_ATTRIBUTES,
  NAVIAN_FORM_LABELS,
  NAVIANS,
  NavianForm,
  TRAIN_COLORS,
  TRAIN_LEVELS,
  TrainColorTheme,
} from './data/navians';
import { getRegionById, getStagesByRegion, REGIONS } from './data/stages';
import { NavianDef, SaveData, TrainColorId } from './types';

export type CollectionMainTab = 'navian' | 'railway';
export type NavianFilter = 'all' | 'owned' | 'locked' | 'rare';
export type RailwaySubFilter = 'all' | 'trains' | 'badges' | 'stations';

export interface CollectionCallbacks {
  getSave: () => SaveData;
  isRegionCleared: (regionId: string) => boolean;
  getStationLevel: (regionId: string) => 1 | 2 | 3;
  onEquipColor: (colorId: TrainColorId) => void;
  onEquipModel: (modelLvl: 1 | 2 | 3) => void;
  onGotoRegion: (regionId: string) => void;
  onGotoDepot: () => void;
  onOpenMissions: () => void;
  onOpenSpecialSchedule: () => void;
  onStateChange: () => void;
}

const STATION_RANK_LABELS: Record<1 | 2 | 3, { stars: string; label: string }> = {
  1: { stars: '★☆☆', label: '木造駅舎' },
  2: { stars: '★★☆', label: 'レンガ豪華駅舎' },
  3: { stars: '★★★', label: '黄金グランド駅舎' },
};

export class CollectionController {
  private mainTab: CollectionMainTab = 'navian';
  private navianFilter: NavianFilter = 'all';
  private attrFilter: string = 'all';
  private formFilter: NavianForm | 'all' = 'all';
  private railwayFilter: RailwaySubFilter = 'all';
  private detailOpen = false;
  private cb: CollectionCallbacks;

  constructor(callbacks: CollectionCallbacks) {
    this.cb = callbacks;
    this.bindDetailModalEvents();
  }

  public getMainTab(): CollectionMainTab {
    return this.mainTab;
  }

  public setMainTab(tab: CollectionMainTab): void {
    this.mainTab = tab;
    this.render();
    this.cb.onStateChange();
  }

  public isDetailOpen(): boolean {
    return this.detailOpen;
  }

  public closeDetail(): void {
    if (!this.detailOpen) return;
    this.detailOpen = false;
    document.getElementById('modal-collection-detail')?.classList.remove('open');
    this.cb.onStateChange();
  }

  private bindDetailModalEvents(): void {
    document.getElementById('btn-detail-close')?.addEventListener('click', () => {
      sound.playClick();
      this.closeDetail();
    });
    document.getElementById('modal-collection-detail')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) {
        sound.playClick();
        this.closeDetail();
      }
    });
  }

  public render(): void {
    const wrap = document.getElementById('encyclopedia-content');
    if (!wrap) return;

    const save = this.cb.getSave();
    const stats = computeCollectionStats(save);

    wrap.innerHTML = `
      <div class="story-card collection-hero-card">
        <div class="collection-hero-top">
          <div>
            <h2 class="section-title" style="margin:0 0 4px;">🏆 鉄道コレクション達成度</h2>
            <div class="collection-hero-sub">
              クリア駅 <strong>${stats.stagesCleared}/${stats.stagesTotal}</strong> ・
              ナビアンや列車を集めて、自分だけの鉄道を育てよう！
            </div>
          </div>
          <div class="collection-percent-badge">
            <span class="collection-percent-num">${stats.overallPercent}%</span>
            <span class="collection-percent-sub">${stats.overallOwned} / ${stats.overallTotal}</span>
          </div>
        </div>
        <div class="collection-overall-bar">
          <div class="collection-overall-fill" style="width:${stats.overallPercent}%"></div>
        </div>
        <div class="collection-stat-chips">
          <span class="collection-stat-chip">🐾 ナビアン <strong>${stats.naviansOwned}/${stats.naviansTotal}</strong>体</span>
          <span class="collection-stat-chip">🚂 車両モデル <strong>${stats.modelsOwned}/${stats.modelsTotal}</strong>種</span>
          <span class="collection-stat-chip">🎨 列車カラー <strong>${stats.colorsOwned}/${stats.colorsTotal}</strong>種</span>
          <span class="collection-stat-chip">🏅 記念バッジ <strong>${stats.badgesOwned}/${stats.badgesTotal}</strong>個</span>
        </div>
      </div>

      <div class="collection-main-tabs" role="tablist" aria-label="図鑑・コレクション切替">
        <button id="tab-col-navian" class="collection-tab-btn${this.mainTab === 'navian' ? ' active' : ''}" role="tab" aria-selected="${this.mainTab === 'navian'}">
          🐾 ナビアン図鑑 <span class="collection-tab-count">${stats.naviansOwned}/${stats.naviansTotal}</span>
        </button>
        <button id="tab-col-railway" class="collection-tab-btn${this.mainTab === 'railway' ? ' active' : ''}" role="tab" aria-selected="${this.mainTab === 'railway'}">
          🚂 鉄道コレクション <span class="collection-tab-count">${stats.modelsOwned + stats.colorsOwned + stats.badgesOwned}/${stats.modelsTotal + stats.colorsTotal + stats.badgesTotal}</span>
        </button>
      </div>

      <div id="collection-tab-body"></div>
    `;

    wrap.querySelector('#tab-col-navian')?.addEventListener('click', () => {
      if (this.mainTab === 'navian') return;
      sound.playClick();
      this.mainTab = 'navian';
      this.render();
      this.cb.onStateChange();
    });
    wrap.querySelector('#tab-col-railway')?.addEventListener('click', () => {
      if (this.mainTab === 'railway') return;
      sound.playClick();
      this.mainTab = 'railway';
      this.render();
      this.cb.onStateChange();
    });

    const body = wrap.querySelector('#collection-tab-body') as HTMLElement;
    if (this.mainTab === 'navian') {
      this.renderNavianEncyclopedia(body, save);
    } else {
      this.renderRailwayCollection(body, save);
    }
  }

  // ==================== TAB 1: ナビアン図鑑 ====================

  private renderNavianEncyclopedia(container: HTMLElement, save: SaveData): void {
    const ownedCount = NAVIANS.filter((n) => save.collectedNavianIds.includes(n.id)).length;
    const lockedCount = NAVIANS.length - ownedCount;
    const rareCount = NAVIANS.filter((n) => isRareNavian(n.id)).length;

    const filterBar = document.createElement('div');
    filterBar.className = 'collection-filter-bar';
    const filters: Array<{ id: NavianFilter; label: string }> = [
      { id: 'all', label: `すべて (${NAVIANS.length})` },
      { id: 'owned', label: `なかま済み (${ownedCount})` },
      { id: 'locked', label: `未発見 (${lockedCount})` },
      { id: 'rare', label: `★ レア・特別 (${rareCount})` },
    ];
    for (const f of filters) {
      const btn = document.createElement('button');
      btn.className = `collection-filter-pill${this.navianFilter === f.id ? ' active' : ''}`;
      btn.textContent = f.label;
      btn.addEventListener('click', () => {
        sound.playClick();
        this.navianFilter = f.id;
        this.render();
      });
      filterBar.appendChild(btn);
    }
    container.appendChild(filterBar);

    // 属性・形態の絞り込み（54体から探しやすく）
    const subFilterBar = document.createElement('div');
    subFilterBar.className = 'collection-filter-bar collection-subfilter-bar';

    const attrLabel = document.createElement('span');
    attrLabel.className = 'collection-filter-label';
    attrLabel.textContent = '属性';
    subFilterBar.appendChild(attrLabel);

    const attrAllBtn = document.createElement('button');
    attrAllBtn.className = `collection-filter-pill${this.attrFilter === 'all' ? ' active' : ''}`;
    attrAllBtn.dataset.attr = 'all';
    attrAllBtn.textContent = 'すべて';
    attrAllBtn.addEventListener('click', () => {
      sound.playClick();
      this.attrFilter = 'all';
      this.render();
    });
    subFilterBar.appendChild(attrAllBtn);

    for (const attr of NAVIAN_ATTRIBUTES) {
      const btn = document.createElement('button');
      btn.className = `collection-filter-pill${this.attrFilter === attr.name ? ' active' : ''}`;
      btn.dataset.attr = attr.name;
      btn.innerHTML = `<span class="attr-dot" style="background:${attr.color}"></span>${attr.name}`;
      btn.addEventListener('click', () => {
        sound.playClick();
        this.attrFilter = attr.name;
        this.render();
      });
      subFilterBar.appendChild(btn);
    }

    const formLabel = document.createElement('span');
    formLabel.className = 'collection-filter-label';
    formLabel.textContent = 'すがた';
    subFilterBar.appendChild(formLabel);

    const formOptions: Array<{ id: NavianForm | 'all'; label: string }> = [
      { id: 'all', label: 'すべて' },
      { id: 'base', label: NAVIAN_FORM_LABELS.base },
      { id: 'evo', label: NAVIAN_FORM_LABELS.evo },
      { id: 'last', label: NAVIAN_FORM_LABELS.last },
    ];
    for (const opt of formOptions) {
      const btn = document.createElement('button');
      btn.className = `collection-filter-pill${this.formFilter === opt.id ? ' active' : ''}`;
      btn.dataset.form = opt.id;
      btn.textContent = opt.label;
      btn.addEventListener('click', () => {
        sound.playClick();
        this.formFilter = opt.id;
        this.render();
      });
      subFilterBar.appendChild(btn);
    }
    container.appendChild(subFilterBar);

    const filtered = NAVIANS.filter((nav) => {
      const owned = save.collectedNavianIds.includes(nav.id);
      if (this.navianFilter === 'owned' && !owned) return false;
      if (this.navianFilter === 'locked' && owned) return false;
      if (this.navianFilter === 'rare' && !isRareNavian(nav.id)) return false;
      if (this.attrFilter !== 'all' && nav.attribute !== this.attrFilter) return false;
      if (this.formFilter !== 'all' && getNavianForm(nav.id) !== this.formFilter) return false;
      return true;
    });

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'story-card collection-empty-msg';
      empty.textContent =
        this.navianFilter === 'locked' && this.attrFilter === 'all' && this.formFilter === 'all'
          ? '🎉 すべてのナビアンと出会いました！コンプリートおめでとう！'
          : 'この絞り込みに合うナビアンはいません。フィルタを変えてみてね。';
      container.appendChild(empty);
      return;
    }

    const activeSeats = save.assignedSeats.slice(0, TRAIN_LEVELS[save.trainLevel].seats);
    const grid = document.createElement('div');
    grid.className = 'navian-grid';

    for (const nav of filtered) {
      const collected = save.collectedNavianIds.includes(nav.id);
      const riding = activeSeats.includes(nav.id);
      const rare = isRareNavian(nav.id);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `navian-card clickable${!collected ? ' locked' : ''}${rare ? ' rare-card' : ''}`;
      card.innerHTML = `
        <div class="navian-card-badges">
          ${rare ? '<span class="col-mini-badge rare">★ レア</span>' : ''}
          ${riding ? '<span class="col-mini-badge riding">🚂 乗車中</span>' : ''}
        </div>
        <img src="${nav.sprite}" alt="${collected ? nav.name : '？？？'}" loading="lazy" decoding="async" style="${
          collected && nav.hueRotate ? `filter:hue-rotate(${nav.hueRotate}deg)` : ''
        }" />
        <span class="attr-tag" style="background:${collected ? nav.attributeColor : '#7a7a7a'};color:${collected && nav.attributeColor === '#FFFFFF' ? '#5b4a2f' : '#fff'}">
          ${collected ? `${nav.attribute}属性 ・ ${nav.roleTitle}` : '未発見のナビアン'}
        </span>
        <div class="navian-card-name">${collected ? nav.name : '？？？'}</div>
        <div class="navian-card-region">📍 ${nav.homeRegionName}</div>
        <p class="navian-card-bio">
          ${collected ? nav.bio : `ヒント：${nav.homeRegionName}で出会えるよ！`}
        </p>
        <span class="col-tap-hint">タップでくわしく ▶</span>
      `;
      card.addEventListener('click', () => {
        sound.playClick();
        this.openNavianDetail(nav, collected, riding);
      });
      grid.appendChild(card);
    }

    container.appendChild(grid);
  }

  // ==================== TAB 2: 鉄道コレクション ====================

  private renderRailwayCollection(container: HTMLElement, save: SaveData): void {
    const subBar = document.createElement('div');
    subBar.className = 'collection-filter-bar';
    const subFilters: Array<{ id: RailwaySubFilter; label: string }> = [
      { id: 'all', label: 'すべて表示' },
      { id: 'trains', label: '🚃 車両・カラー' },
      { id: 'badges', label: '🏅 記念バッジ' },
      { id: 'stations', label: '🏰 駅の発展記録' },
    ];
    for (const sf of subFilters) {
      const btn = document.createElement('button');
      btn.className = `collection-filter-pill${this.railwayFilter === sf.id ? ' active' : ''}`;
      btn.textContent = sf.label;
      btn.addEventListener('click', () => {
        sound.playClick();
        this.railwayFilter = sf.id;
        this.render();
      });
      subBar.appendChild(btn);
    }
    container.appendChild(subBar);

    const sectionsWrap = document.createElement('div');
    sectionsWrap.className = 'collection-sections-stack';

    if (this.railwayFilter === 'all' || this.railwayFilter === 'trains') {
      sectionsWrap.appendChild(this.buildTrainModelsSection(save));
      sectionsWrap.appendChild(this.buildTrainColorsSection(save));
    }
    if (this.railwayFilter === 'all' || this.railwayFilter === 'badges') {
      sectionsWrap.appendChild(this.buildBadgesSection(save));
    }
    if (this.railwayFilter === 'all' || this.railwayFilter === 'stations') {
      sectionsWrap.appendChild(this.buildStationRecordsSection(save));
    }

    container.appendChild(sectionsWrap);
  }

  private buildTrainModelsSection(save: SaveData): HTMLElement {
    const card = document.createElement('div');
    card.className = 'story-card';
    const ownedCount = save.trainLevel;
    const totalCount = 3;
    const activeModelLvl = save.equippedTrainModel ?? save.trainLevel;
    const colorTheme = getTrainColor(save.equippedColor);
    const hueStyle = colorTheme.hueRotate ? `filter:hue-rotate(${colorTheme.hueRotate}deg)` : '';

    card.innerHTML = `
      <div class="collection-sec-head">
        <h3 class="section-title" style="margin:0;">🚂 車両モデルコレクション</h3>
        <span class="collection-sec-count">${ownedCount} / ${totalCount} 種</span>
      </div>
      <div class="collection-train-grid"></div>
    `;

    const grid = card.querySelector('.collection-train-grid')!;
    for (const lvl of [1, 2, 3] as const) {
      const info = TRAIN_LEVELS[lvl];
      const unlocked = lvl <= save.trainLevel;
      const equipped = activeModelLvl === lvl;
      const item = document.createElement('button');
      item.type = 'button';
      item.className = `collection-item-card${equipped ? ' equipped' : ''}${!unlocked ? ' locked' : ''}`;
      item.innerHTML = `
        <span class="col-status-pill ${equipped ? 'equipped' : unlocked ? 'owned' : 'locked'}">
          ${equipped ? '🚂 乗車中' : unlocked ? '✅ 解放済み' : `🔒 LV.${lvl}`}
        </span>
        <div class="collection-train-thumb">
          <img src="${info.sprite}" alt="${info.name}" style="${unlocked ? hueStyle : ''}" />
        </div>
        <div class="collection-item-title">${info.name}</div>
        <div class="collection-item-meta">客車 ${info.cars}両 ・ 定員 ${info.seats}体</div>
        <div class="collection-item-hint">
          ${unlocked ? 'タップでくわしく ▶' : `列車基地で 🪙${info.upgradeCost} で強化`}
        </div>
      `;
      item.addEventListener('click', () => {
        sound.playClick();
        this.openTrainModelDetail(lvl, unlocked, equipped);
      });
      grid.appendChild(item);
    }

    return card;
  }

  private buildTrainColorsSection(save: SaveData): HTMLElement {
    const card = document.createElement('div');
    card.className = 'story-card';
    const ownedCount = TRAIN_COLORS.filter((c) => save.unlockedColors.includes(c.id)).length;
    const activeModel = TRAIN_LEVELS[save.equippedTrainModel ?? save.trainLevel];

    card.innerHTML = `
      <div class="collection-sec-head">
        <h3 class="section-title" style="margin:0;">🎨 列車カラーコレクション</h3>
        <span class="collection-sec-count">${ownedCount} / ${TRAIN_COLORS.length} 種</span>
      </div>
      <div class="collection-color-grid"></div>
    `;

    const grid = card.querySelector('.collection-color-grid')!;
    for (const theme of TRAIN_COLORS) {
      const owned = save.unlockedColors.includes(theme.id);
      const equipped = save.equippedColor === theme.id;
      const cat = getTrainColorCategory(theme);
      const hueStyle = theme.hueRotate ? `filter:hue-rotate(${theme.hueRotate}deg)` : '';

      const item = document.createElement('button');
      item.type = 'button';
      item.className = `collection-item-card${equipped ? ' equipped' : ''}${!owned ? ' locked' : ''}`;
      item.innerHTML = `
        <div class="collection-color-top-row">
          <span class="col-cat-tag ${cat.kind}">${cat.label}</span>
          <span class="col-status-pill ${equipped ? 'equipped' : owned ? 'owned' : 'locked'}">
            ${equipped ? '✓ 装備中' : owned ? '✅ 所持' : '🔒 未解放'}
          </span>
        </div>
        <div class="collection-color-preview" style="border-color:${theme.accent}">
          <img src="${activeModel.sprite}" alt="${theme.name}" style="${owned ? hueStyle : ''}" />
          <span class="collection-swatch-chip" style="background:${theme.swatch}"></span>
        </div>
        <div class="collection-item-title">${theme.name}</div>
        <div class="collection-item-hint">
          ${
            owned
              ? 'タップで詳細・きせかえ ▶'
              : theme.missionOnly
                ? theme.unlockHint ?? 'ミッション・イベントで解放'
                : `列車基地で 🪙${theme.cost} で解放`
          }
        </div>
      `;
      item.addEventListener('click', () => {
        sound.playClick();
        this.openTrainColorDetail(theme, owned, equipped);
      });
      grid.appendChild(item);
    }

    return card;
  }

  private buildBadgesSection(save: SaveData): HTMLElement {
    const card = document.createElement('div');
    card.className = 'story-card';
    const earnedCount = ALL_BADGES.filter((b) => save.earnedBadgeIds.includes(b.id)).length;

    card.innerHTML = `
      <div class="collection-sec-head">
        <h3 class="section-title" style="margin:0;">🏅 記念バッジコレクション</h3>
        <span class="collection-sec-count">${earnedCount} / ${ALL_BADGES.length} 個</span>
      </div>
      <div class="collection-badge-grid"></div>
    `;

    const grid = card.querySelector('.collection-badge-grid')!;
    for (const badge of ALL_BADGES) {
      const earned = save.earnedBadgeIds.includes(badge.id);
      const isSchedule = badge.category === 'schedule';
      const isSpecial = badge.category === 'special';
      const item = document.createElement('button');
      item.type = 'button';
      item.className = `collection-badge-card${earned ? ' earned' : ' locked'}${
        isSpecial ? ' special-badge' : isSchedule ? ' schedule-badge' : ''
      }`;
      item.innerHTML = `
        <span class="col-cat-tag ${isSchedule ? 'schedule' : isSpecial ? 'special' : 'mission'}">
          ${isSchedule ? '⏰ 特別ダイヤ' : isSpecial ? '★ スペシャル' : '🎯 ミッション'}
        </span>
        <div class="collection-badge-icon">${earned ? badge.icon : '🔒'}</div>
        <div class="collection-badge-name">${earned ? badge.name : '？？？バッジ'}</div>
        <div class="collection-badge-src">${badge.sourceTitle}</div>
      `;
      item.addEventListener('click', () => {
        sound.playClick();
        this.openBadgeDetail(badge, earned);
      });
      grid.appendChild(item);
    }

    return card;
  }

  private buildStationRecordsSection(save: SaveData): HTMLElement {
    const card = document.createElement('div');
    card.className = 'story-card';
    const clearedRegions = REGIONS.filter((r) => this.cb.isRegionCleared(r.id)).length;

    card.innerHTML = `
      <div class="collection-sec-head">
        <h3 class="section-title" style="margin:0;">🏰 駅の発展・エリア踏破きろく</h3>
        <span class="collection-sec-count">制覇 ${clearedRegions} / ${REGIONS.length} エリア</span>
      </div>
      <div class="station-record-grid"></div>
    `;

    const grid = card.querySelector('.station-record-grid')!;
    for (const reg of REGIONS) {
      const stages = getStagesByRegion(reg.id);
      const clearedNum = stages.filter((s) => save.clearedStageIds.includes(s.id)).length;
      const stLevel = this.cb.getStationLevel(reg.id);
      const rank = STATION_RANK_LABELS[stLevel];
      const sprite = reg.isSpecialRegion ? 'assets/sprites/station_special.png' : getStationSprite(stLevel);
      const nav = getNavianById(reg.navianId);
      const allCleared = stages.length > 0 && clearedNum === stages.length;

      const item = document.createElement('button');
      item.type = 'button';
      item.className = `station-record-card${allCleared ? ' cleared' : ''}${
        reg.isSpecialRegion ? ' special' : ''
      }`;
      item.innerHTML = `
        <img class="station-record-img" src="${sprite}" alt="${reg.name}" loading="lazy" decoding="async" />
        <div class="station-record-body">
          <div class="station-record-name">${reg.name}</div>
          <div class="station-record-rank">
            ${reg.isSpecialRegion ? '👑★ スペシャル祝祭駅舎' : `${rank.stars} ${rank.label}`}
          </div>
          <div class="station-record-meta">
            <span>クリア ${clearedNum}/${stages.length}駅</span>
            <span class="station-record-nav"><img src="${nav.sprite}" alt="${nav.name}" loading="lazy" decoding="async" /> ${nav.name}</span>
          </div>
        </div>
      `;
      item.addEventListener('click', () => {
        sound.playClick();
        this.cb.onGotoRegion(reg.id);
      });
      grid.appendChild(item);
    }

    return card;
  }

  // ==================== DETAIL MODAL ====================

  private openDetailModal(html: string, actions: Array<{ label: string; cls: string; onClick: () => void }>): void {
    const modal = document.getElementById('modal-collection-detail');
    const body = document.getElementById('collection-detail-body');
    const actionsEl = document.getElementById('collection-detail-actions');
    if (!modal || !body || !actionsEl) return;

    body.innerHTML = html;
    actionsEl.innerHTML = '';
    for (const act of actions) {
      const btn = document.createElement('button');
      btn.className = `btn ${act.cls}`;
      btn.textContent = act.label;
      btn.addEventListener('click', () => {
        sound.playClick();
        act.onClick();
      });
      actionsEl.appendChild(btn);
    }

    this.detailOpen = true;
    modal.classList.add('open');
    this.cb.onStateChange();
  }

  private openNavianDetail(nav: NavianDef, collected: boolean, riding: boolean): void {
    const rare = isRareNavian(nav.id);
    const hint = getNavianUnlockHint(nav);
    const homeReg = getRegionById(nav.homeRegionId);
    const cheerListHtml = collected
      ? `<div class="detail-cheer-box">
           <div class="detail-sub-label">💬 ナビアンのひとこと</div>
           ${nav.cheerLines.map((line) => `<div class="detail-cheer-line">「${line}」</div>`).join('')}
         </div>`
      : `<div class="detail-hint-box">
           <div class="detail-sub-label">🔍 出会うためのヒント</div>
           <p style="margin:4px 0 0;">${hint}</p>
         </div>`;

    const html = `
      <div class="detail-hero-box${!collected ? ' locked' : ''}${rare ? ' rare' : ''}">
        <img src="${nav.sprite}" alt="${collected ? nav.name : '？？？'}" style="${
          collected && nav.hueRotate ? `filter:hue-rotate(${nav.hueRotate}deg)` : ''
        }" />
      </div>
      <div class="detail-pill-row">
        ${rare ? '<span class="col-mini-badge rare">★ レアナビアン</span>' : ''}
        <span class="attr-tag" style="background:${collected ? nav.attributeColor : '#7a7a7a'};color:${collected && nav.attributeColor === '#FFFFFF' ? '#5b4a2f' : '#fff'}">
          ${collected ? `${nav.attribute}属性 ・ ${nav.roleTitle}` : '未発見のナビアン'}
        </span>
        ${riding ? '<span class="col-mini-badge riding">🚂 いま乗車中</span>' : ''}
      </div>
      <h3 class="detail-title">${collected ? nav.name : '？？？'}</h3>
      <div class="detail-meta-line">📍 出会える場所：<strong>${nav.homeRegionName}</strong></div>
      <p class="detail-desc">
        ${collected ? nav.bio : 'まだ出会っていないナビアンです。エリアの駅をクリアして仲間になってもらおう！'}
      </p>
      ${cheerListHtml}
    `;

    const actions: Array<{ label: string; cls: string; onClick: () => void }> = [];
    if (collected) {
      actions.push({
        label: '🏭 列車基地で乗せる',
        cls: 'btn-gold btn-sm',
        onClick: () => {
          this.closeDetail();
          this.cb.onGotoDepot();
        },
      });
    } else if (homeReg) {
      actions.push({
        label: '🗺️ このエリアを見る',
        cls: 'btn-blue btn-sm',
        onClick: () => {
          this.closeDetail();
          this.cb.onGotoRegion(homeReg.id);
        },
      });
    }

    this.openDetailModal(html, actions);
  }

  private openTrainModelDetail(lvl: 1 | 2 | 3, unlocked: boolean, equipped: boolean): void {
    const info = TRAIN_LEVELS[lvl];
    const save = this.cb.getSave();
    const colorTheme = getTrainColor(save.equippedColor);
    const hueStyle = colorTheme.hueRotate ? `filter:hue-rotate(${colorTheme.hueRotate}deg)` : '';

    const html = `
      <div class="detail-hero-box train-box${!unlocked ? ' locked' : ''}">
        <img src="${info.sprite}" alt="${info.name}" style="${unlocked ? hueStyle : ''}" />
      </div>
      <div class="detail-pill-row">
        <span class="col-status-pill ${equipped ? 'equipped' : unlocked ? 'owned' : 'locked'}">
          ${equipped ? '🚂 乗車中' : unlocked ? '✅ 解放済み' : `🔒 LEVEL ${lvl}で解放`}
        </span>
        <span class="collection-stat-chip">🚃 客車 ${info.cars}両</span>
        <span class="collection-stat-chip">🐾 定員 ${info.seats}体</span>
      </div>
      <h3 class="detail-title">LEVEL ${info.level}：${info.name}</h3>
      <p class="detail-desc">${info.desc}</p>
      ${
        !unlocked
          ? `<div class="detail-hint-box">
               <div class="detail-sub-label">🔓 解放条件</div>
               <p style="margin:4px 0 0;">列車基地でレールコイン 🪙${info.upgradeCost} を使って列車を強化すると解放されます！</p>
             </div>`
          : ''
      }
    `;

    const actions: Array<{ label: string; cls: string; onClick: () => void }> = [];
    if (unlocked && !equipped) {
      actions.push({
        label: '🚂 この車両にのりかえる',
        cls: 'btn-green btn-sm',
        onClick: () => {
          this.cb.onEquipModel(lvl);
          this.closeDetail();
          this.render();
        },
      });
    } else if (!unlocked) {
      actions.push({
        label: '🏭 列車基地へ行く',
        cls: 'btn-gold btn-sm',
        onClick: () => {
          this.closeDetail();
          this.cb.onGotoDepot();
        },
      });
    }

    this.openDetailModal(html, actions);
  }

  private openTrainColorDetail(theme: TrainColorTheme, owned: boolean, equipped: boolean): void {
    const save = this.cb.getSave();
    const activeModel = TRAIN_LEVELS[save.equippedTrainModel ?? save.trainLevel];
    const cat = getTrainColorCategory(theme);
    const hueStyle = theme.hueRotate ? `filter:hue-rotate(${theme.hueRotate}deg)` : '';

    const unlockText = !theme.missionOnly
      ? theme.cost === 0
        ? '最初から持っているクラシックカラーだよ！'
        : `列車基地でレールコイン 🪙${theme.cost} を使って解放できるよ！`
      : theme.unlockHint ?? 'おでかけミッションやスペシャル駅で解放できる限定カラーだよ！';

    const html = `
      <div class="detail-hero-box train-box${!owned ? ' locked' : ''}">
        <img src="${activeModel.sprite}" alt="${theme.name}" style="${owned ? hueStyle : ''}" />
        <span class="collection-swatch-chip large" style="background:${theme.swatch}"></span>
      </div>
      <div class="detail-pill-row">
        <span class="col-cat-tag ${cat.kind}">${cat.label}</span>
        <span class="col-status-pill ${equipped ? 'equipped' : owned ? 'owned' : 'locked'}">
          ${equipped ? '✓ いま装備中' : owned ? '✅ 所持中' : '🔒 未解放'}
        </span>
      </div>
      <h3 class="detail-title">${theme.name}</h3>
      <div class="detail-hint-box">
        <div class="detail-sub-label">${owned ? '✨ カラーの入手方法' : '🔓 解放条件'}</div>
        <p style="margin:4px 0 0;">${unlockText}</p>
      </div>
    `;

    const actions: Array<{ label: string; cls: string; onClick: () => void }> = [];
    if (owned && !equipped) {
      actions.push({
        label: '🎨 このカラーにきせかえる',
        cls: 'btn-green btn-sm',
        onClick: () => {
          this.cb.onEquipColor(theme.id);
          this.closeDetail();
          this.render();
        },
      });
    } else if (!owned) {
      if (cat.kind === 'shop') {
        actions.push({
          label: '🏭 列車基地で解放する',
          cls: 'btn-gold btn-sm',
          onClick: () => {
            this.closeDetail();
            this.cb.onGotoDepot();
          },
        });
      } else if (cat.kind === 'mission') {
        actions.push({
          label: '🎯 ミッションを見る',
          cls: 'btn-green btn-sm',
          onClick: () => {
            this.closeDetail();
            this.cb.onOpenMissions();
          },
        });
      } else if (cat.kind === 'schedule') {
        actions.push({
          label: '⏰ 特別ダイヤを見る',
          cls: 'btn-primary btn-sm',
          onClick: () => {
            this.closeDetail();
            this.cb.onOpenSpecialSchedule();
          },
        });
      } else {
        const targetReg = theme.id === 'golden_festival' ? 'special_festival' : 'special_gold';
        actions.push({
          label: '★ スペシャル駅を見る',
          cls: 'btn-gold btn-sm',
          onClick: () => {
            this.closeDetail();
            this.cb.onGotoRegion(targetReg);
          },
        });
      }
    }

    this.openDetailModal(html, actions);
  }

  private openBadgeDetail(badge: BadgeCatalogItem, earned: boolean): void {
    const save = this.cb.getSave();
    const nav = badge.navianId ? getNavianById(badge.navianId) : null;
    const mission = badge.missionId ? getMissionById(badge.missionId) : undefined;
    const progText = mission
      ? `（現在の進捗：${getMissionProgress(save, mission)} / ${mission.target}）`
      : '';
    const bonusColorHtml = badge.unlockColor
      ? `<div class="detail-meta-line">🎨 関連カラー：<strong>${getTrainColor(badge.unlockColor).name}</strong></div>`
      : '';
    const isSchedule = badge.category === 'schedule';
    const isSpecial = badge.category === 'special';

    const html = `
      <div class="detail-hero-box badge-box${!earned ? ' locked' : ''}">
        <span class="detail-big-badge">${earned ? badge.icon : '🔒'}</span>
      </div>
      <div class="detail-pill-row">
        <span class="col-cat-tag ${isSchedule ? 'schedule' : isSpecial ? 'special' : 'mission'}">
          ${isSchedule ? '⏰ 特別ダイヤ限定スタンプ' : isSpecial ? '★ スペシャル駅記念' : '🎯 ミッション記念'}
        </span>
        <span class="col-status-pill ${earned ? 'owned' : 'locked'}">
          ${earned ? '✅ かくとく済み' : '🔒 未獲得'}
        </span>
      </div>
      <h3 class="detail-title">${earned ? badge.name : '？？？バッジ'}</h3>
      <div class="detail-meta-line">📋 ${badge.sourceTitle} ${progText}</div>
      ${bonusColorHtml}
      ${
        nav
          ? `<div class="detail-nav-mini">
               <img src="${nav.sprite}" alt="${nav.name}" />
               <span>${nav.name}「${badge.description}」</span>
             </div>`
          : `<p class="detail-desc">${badge.description}</p>`
      }
      ${
        !earned
          ? `<div class="detail-hint-box">
               <div class="detail-sub-label">🔓 獲得のヒント</div>
               <p style="margin:4px 0 0;">${badge.unlockHint}</p>
             </div>`
          : ''
      }
    `;

    const actions: Array<{ label: string; cls: string; onClick: () => void }> = [];
    if (!earned) {
      if (badge.category === 'mission') {
        actions.push({
          label: '🎯 ミッションを開く',
          cls: 'btn-green btn-sm',
          onClick: () => {
            this.closeDetail();
            this.cb.onOpenMissions();
          },
        });
      } else if (badge.category === 'schedule') {
        actions.push({
          label: '⏰ 特別ダイヤへ挑戦',
          cls: 'btn-primary btn-sm',
          onClick: () => {
            this.closeDetail();
            this.cb.onOpenSpecialSchedule();
          },
        });
      } else {
        const regId = badge.id === 'badge_special_festival' ? 'special_festival' : 'special_gold';
        actions.push({
          label: '★ スペシャル駅へ行く',
          cls: 'btn-gold btn-sm',
          onClick: () => {
            this.closeDetail();
            this.cb.onGotoRegion(regId);
          },
        });
      }
    }

    this.openDetailModal(html, actions);
  }
}
