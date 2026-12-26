<script setup>
import { useWindowScroll } from '@vueuse/core'
import { PerfectScrollbar } from 'vue3-perfect-scrollbar'
import { useDisplay } from 'vuetify'
import NavbarThemeSwitcher from '@/layouts/components/NavbarThemeSwitcher.vue'
import { VNodeRenderer } from '@layouts/components/VNodeRenderer'
import { themeConfig } from '@themeConfig'
import { useRoute, useRouter } from 'vue-router'
import { ref, watch, computed, onMounted, onBeforeUnmount } from 'vue'
import { useUserAuth } from '@/stores/userAuth.js'
import { useSellerAuth } from '@/stores/sellerAuth.js'
import { useCompareStore } from '@/stores/compare.js'
import { useConfigStore } from '@core/stores/config'
import { useI18n } from 'vue-i18n'
import logoDark from '@images/logo/logo-dark.png'
import logoLight from '@images/logo/logo-light.png'
import { accountInitials, currentAccount } from '@/utils/account.js'

const props = defineProps({ activeId: String })

const display = useDisplay()
const { y } = useWindowScroll()
const route = useRoute()
const router = useRouter()

const { locale, t } = useI18n({ useScope: 'global' })
const configStore = useConfigStore()
const compareStore = useCompareStore()
const appLogo = useGenerateImageVariant(logoDark, logoLight)

const sidebar = ref(false)

// نفس سلوك Vuexy الأصلي
watch(
  () => display,
  () => {
    return display.mdAndUp ? (sidebar.value = false) : sidebar.value
  },
  { deep: true },
)

// ✅ Search => filter[global]
const search = ref(String(route.query['filter[global]'] || ''))

watch(
  () => route.query['filter[global]'],
  (val) => {
    search.value = String(val || '')
  },
)

const goSearch = async () => {
  const value = search.value.trim()

  await router.push({
    path: '/user/cars',
    query: value ? { 'filter[global]': value } : {},
  })

  sidebar.value = false
}

// ✅ Keep Navbar Always Fixed & Visible
const isNavHidden = ref(false)

// ✅ force reactive re-check for localStorage changes (login/logout)
const authKey = ref(0)
const syncAuth = () => {
  authKey.value++
}

onMounted(() => {
  window.addEventListener('auth:changed', syncAuth)
})
onBeforeUnmount(() => {
  window.removeEventListener('auth:changed', syncAuth)
})

const isSeller = computed(() => {
  authKey.value
  return !!localStorage.getItem('seller_token')
})

const account = computed(() => {
  authKey.value
  return currentAccount().data || {}
})

const isLoggedIn = computed(() => {
  authKey.value // ✅ makes it reactive
  return !!(localStorage.getItem('user_token') || localStorage.getItem('seller_token'))
})

// Ensure langConfig is always a valid array for VList
const safeLangConfig = computed(() => themeConfig.app.i18n.langConfig || [])

const logout = async () => {
  if (isSeller.value) await useSellerAuth().logout()
  if (localStorage.getItem('user_token')) await useUserAuth().logout()

  sidebar.value = false

  if (route.path.startsWith('/user') || route.path.startsWith('/seller')) {
    await router.push('/')
  }
}
</script>

<template>
  <!-- 👉 Navigation drawer for mobile devices -->
  <VNavigationDrawer v-model="sidebar" width="290" data-allow-mismatch disable-resize-watcher class="mobile-nav-drawer">
    <PerfectScrollbar :options="{ wheelPropagation: false }" class="h-100">
      <div class="pa-4 d-flex flex-column h-100">
        <!-- Mobile Drawer Header -->
        <div class="d-flex align-center justify-space-between pb-4 border-b mb-4">
          <RouterLink to="/" class="brand-logo-link" @click="sidebar = false">
            <div class="navbar-logo-badge">
              <img :src="appLogo" alt="NegmCars" class="navbar-logo-img" />
            </div>
            <span class="app-logo-title mb-0">
              <span class="logo-brand-text">Negm</span><span class="logo-accent-text">Cars</span>
            </span>
          </RouterLink>

          <VBtn
            icon="tabler-x"
            variant="tonal"
            size="small"
            color="default"
            rounded="circle"
            @click="sidebar = false"
          />
        </div>

        <div class="d-flex flex-column gap-y-2 flex-grow-1">
          <!-- ✅ Main Links -->
          <RouterLink
            to="/user/cars"
            class="mobile-drawer-link font-weight-bold"
            :class="
              route.path === '/user/cars' && route.query['filter[type]'] !== 'motorcycle'
                ? 'active-drawer-link'
                : ''
            "
            @click="sidebar = false"
          >
            <span>{{ t('cars') }}</span>
          </RouterLink>

          <RouterLink
            to="/user/best-deals"
            class="mobile-drawer-link font-weight-bold"
            :class="route.path.startsWith('/user/best-deals') ? 'active-drawer-link' : ''"
            @click="sidebar = false"
          >
            <span>{{ t('bestDeals') }}</span>
          </RouterLink>

          <RouterLink
            :to="{
              path: '/user/cars',
              query: { 'filter[type]': 'motorcycle', sort: '-created_at' },
            }"
            class="mobile-drawer-link font-weight-bold"
            :class="
              route.path === '/user/cars' && route.query['filter[type]'] === 'motorcycle'
                ? 'active-drawer-link'
                : ''
            "
            @click="sidebar = false"
          >
            <span>{{ t('bikes') }}</span>
          </RouterLink>

          <RouterLink
            to="/user/sell"
            class="mobile-drawer-link font-weight-bold"
            :class="route.path === '/user/sell' ? 'active-drawer-link' : ''"
            @click="sidebar = false"
          >
            <span>{{ t('sell') }}</span>
          </RouterLink>

          <RouterLink
            to="/user/favorites"
            class="mobile-drawer-link font-weight-bold"
            :class="route.path.startsWith('/user/favorites') ? 'active-drawer-link' : ''"
            @click="sidebar = false"
          >
            <span>{{ t('favorites') }}</span>
          </RouterLink>

          <RouterLink
            to="/user/sellers"
            class="mobile-drawer-link font-weight-bold"
            :class="route.path === '/user/sellers' ? 'active-drawer-link' : ''"
            @click="sidebar = false"
          >
            <span>{{ t('showrooms') }}</span>
          </RouterLink>

          <VDivider class="my-3" />

          <!-- ✅ Auth (User) -->
          <template v-if="!isLoggedIn">
            <VBtn
              block
              color="primary"
              variant="elevated"
              to="/login"
              size="large"
              rounded="xl"
              class="auth-main-btn mt-1"
              @click="sidebar = false"
            >
              <VIcon icon="tabler-login" class="me-2" size="20" />
              {{ t('login') }}
            </VBtn>
          </template>

          <template v-else>
            <RouterLink
              v-if="isSeller"
              to="/seller/dashboard"
              class="mobile-drawer-link font-weight-bold text-primary"
              @click="sidebar = false"
            >
              <VIcon icon="tabler-building-store" size="18" class="me-2" />
              <span>{{ locale === 'ar' ? 'لوحة تحكم المعرض' : 'Showroom Dashboard' }}</span>
            </RouterLink>

            <RouterLink
              to="/user/profile"
              class="mobile-drawer-link font-weight-bold"
              :class="route.path.startsWith('/user') ? 'active-drawer-link' : ''"
              @click="sidebar = false"
            >
              <span class="account-circle account-circle--small me-2">{{ accountInitials(account) }}</span>
              <span>{{ t('profile') }}</span>
            </RouterLink>

            <div
              class="mobile-drawer-link font-weight-bold text-error cursor-pointer"
              @click="logout"
            >
              <span>{{ t('logout') }}</span>
            </div>
          </template>

          <VDivider class="my-3" />

          <!-- Mobile Settings Section Card -->
          <div class="drawer-settings-card pa-3 rounded-xl border">
            <div class="text-caption font-weight-bold text-uppercase opacity-70 mb-3 d-flex align-center gap-1">
              <VIcon icon="tabler-settings" size="15" />
              <span>{{ t('settings') }}</span>
            </div>

            <!-- Language Switcher in Drawer -->
            <div class="mb-3">
              <div class="text-xs font-weight-bold opacity-75 mb-1.5">{{ t('language') }}</div>
              <div class="drawer-segmented-group">
                <button
                  v-for="lang in safeLangConfig"
                  :key="lang.i18nLang"
                  type="button"
                  class="drawer-segmented-btn"
                  :class="{ 'is-active': locale === lang.i18nLang }"
                  @click="locale = lang.i18nLang"
                >
                  {{ lang.label }}
                </button>
              </div>
            </div>

            <!-- Theme Switcher in Drawer -->
            <div>
              <div class="text-xs font-weight-bold opacity-75 mb-1.5">{{ t('theme') }}</div>
              <div class="drawer-segmented-group drawer-segmented-group--grid">
                <button
                  type="button"
                  class="drawer-segmented-btn"
                  :class="{ 'is-active': configStore.theme === 'amberLight' }"
                  @click="configStore.theme = 'amberLight'"
                >
                  <span class="theme-swatch theme-swatch--amber me-1" />
                  <span>{{ t('amberLight') }}</span>
                </button>
                <button
                  type="button"
                  class="drawer-segmented-btn"
                  :class="{ 'is-active': configStore.theme === 'emberDark' }"
                  @click="configStore.theme = 'emberDark'"
                >
                  <span class="theme-swatch theme-swatch--ember me-1" />
                  <span>{{ t('emberDark') }}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PerfectScrollbar>
  </VNavigationDrawer>

  <!-- 👉 Navbar for desktop devices -->
  <div class="front-page-navbar" :class="{ 'navbar-is-hidden': isNavHidden }">
    <div class="front-page-navbar">
      <VAppBar
        height="64"
        :color="
          $vuetify.theme.current.dark
            ? 'rgba(var(--v-theme-surface), 0.38)'
            : 'rgba(255, 255, 255, 0.85)'
        "
        :class="[
          y > 10
            ? 'app-bar-scrolled'
            : $vuetify.theme.current.dark
              ? 'app-bar-dark'
              : 'app-bar-light',
          $vuetify.theme.current.dark ? 'is-dark-theme' : 'is-light-theme',
          { 'app-bar-hidden': isNavHidden, 'app-bar-compare-mode': compareStore.isCompareMode && route.path !== '/user/compare' },
          'elevation-0',
        ]"
        class="navbar-blur"
      >
        <!-- toggle icon for mobile device -->
        <IconBtn
          id="vertical-nav-toggle-btn"
          class="ms-n2 me-1 d-inline-block d-md-none"
          @click="sidebar = !sidebar"
        >
          <VIcon size="22" icon="tabler-menu-2" color="rgba(var(--v-theme-on-surface))" />
        </IconBtn>

        <!-- Title & Brand Logo -->
        <div class="logo-title-wrapper d-flex align-center me-sm-4 me-1">
          <RouterLink
            to="/"
            class="brand-logo-link"
          >
            <div class="navbar-logo-badge">
              <img :src="appLogo" alt="NegmCars" class="navbar-logo-img" />
            </div>
            <span class="app-logo-title mb-0">
              <span class="logo-brand-text">Negm</span><span class="logo-accent-text">Cars</span>
            </span>
          </RouterLink>
        </div>

        <!-- ✅ Links (Desktop) -->
        <div class="nav-links-pill align-center d-none d-md-flex">
          <RouterLink
            to="/user/cars"
            class="nav-link font-weight-bold"
            :class="
              route.path === '/user/cars' && route.query['filter[type]'] !== 'motorcycle'
                ? 'active-link'
                : ''
            "
          >
            {{ t('cars') }}
          </RouterLink>

          <RouterLink
            to="/user/best-deals"
            class="nav-link font-weight-bold"
            :class="route.path.startsWith('/user/best-deals') ? 'active-link' : ''"
          >
            {{ t('bestDeals') }}
          </RouterLink>

          <RouterLink
            :to="{
              path: '/user/cars',
              query: { 'filter[type]': 'motorcycle', sort: '-created_at' },
            }"
            class="nav-link font-weight-bold"
            :class="
              route.path === '/user/cars' && route.query['filter[type]'] === 'motorcycle'
                ? 'active-link'
                : ''
            "
          >
            {{ t('bikes') }}
          </RouterLink>

          <RouterLink
            to="/user/sell"
            class="nav-link font-weight-bold"
            :class="route.path === '/user/sell' ? 'active-link' : ''"
          >
            {{ t('sell') }}
          </RouterLink>

          <RouterLink
            to="/user/favorites"
            class="nav-link font-weight-bold"
            :class="route.path.startsWith('/user/favorites') ? 'active-link' : ''"
          >
            {{ t('favorites') }}
          </RouterLink>

          <RouterLink
            to="/user/sellers"
            class="nav-link font-weight-bold"
            :class="route.path === '/user/sellers' ? 'active-link' : ''"
          >
            {{ t('showrooms') }}
          </RouterLink>
        </div>

        <VSpacer class="d-md-none" />

        <div
          v-if="compareStore.isCompareMode && route.path !== '/user/compare'"
          class="navbar-compare-chip d-none d-sm-inline-flex me-2"
        >
          <span class="navbar-compare-chip__dot" />
          <span>{{ locale === 'ar' ? 'وضع المقارنة' : 'VS MODE' }}</span>
        </div>

        <!-- ✅ Auth & Settings Area -->
        <template v-if="!isLoggedIn">
          <!-- Settings Dropdown (Before Login) -->
          <VMenu close-on-content-click="false" offset="12px" width="230">
            <template #activator="{ props }">
              <VBtn v-bind="props" variant="text" class="settings-toggle-btn mx-1 d-none d-sm-inline-flex" icon>
                <VIcon icon="tabler-dots-vertical" size="22" />
              </VBtn>
            </template>

            <VList class="settings-menu-list pa-2" style="border-radius: 12px">
              <!-- Language Section -->
              <div class="px-3 py-1 text-caption font-weight-bold text-uppercase opacity-60">
                {{ t('language') }}
              </div>
              <VListItem
                v-for="lang in safeLangConfig"
                :key="lang.i18nLang"
                :value="lang.i18nLang"
                :active="locale === lang.i18nLang"
                color="primary"
                rounded="lg"
                class="mb-1"
                @click="locale = lang.i18nLang"
              >
                <template #prepend>
                  <VIcon
                    :icon="locale === lang.i18nLang ? 'tabler-circle-check-filled' : 'tabler-circle'"
                    size="18"
                    class="me-2"
                  />
                </template>
                <VListItemTitle>{{ lang.label }}</VListItemTitle>
              </VListItem>

              <VDivider class="my-2" />

              <!-- Theme Section -->
              <div class="px-3 py-1 text-caption font-weight-bold text-uppercase opacity-60">
                {{ t('theme') }}
              </div>

              <VListItem
                :active="configStore.theme === 'amberLight'"
                color="primary"
                rounded="lg"
                class="mb-1"
                @click="configStore.theme = 'amberLight'"
              >
                <template #prepend>
                  <span class="theme-swatch theme-swatch--amber me-2" />
                </template>
                <VListItemTitle>{{ t('amberLight') }}</VListItemTitle>
              </VListItem>

              <VListItem
                :active="configStore.theme === 'emberDark'"
                color="primary"
                rounded="lg"
                @click="configStore.theme = 'emberDark'"
              >
                <template #prepend>
                  <span class="theme-swatch theme-swatch--ember me-2" />
                </template>
                <VListItemTitle>{{ t('emberDark') }}</VListItemTitle>
              </VListItem>
            </VList>
          </VMenu>

          <!-- Login Button -->
          <VBtn
            color="primary"
            variant="elevated"
            to="/login"
            class="ms-sm-1 ms-1 auth-main-btn"
            rounded="xl"
          >
            <VIcon icon="tabler-user-circle" class="auth-btn-icon me-sm-2 me-1" size="18" />
            <span class="d-none d-sm-inline">{{ t('login') }}</span>
            <span class="d-inline d-sm-none">{{ $i18n.locale === 'ar' ? 'دخول' : 'Login' }}</span>
          </VBtn>
        </template>

        <template v-else>
          <!-- ✅ Unified User Menu (After Login) -->
          <VMenu close-on-content-click="false" offset="12px" width="260">
            <template #activator="{ props }">
              <button
                v-bind="props"
                type="button"
                class="ms-sm-3 ms-1 profile-main-btn"
                :aria-label="t('profile')"
              >
                <span class="account-circle">{{ accountInitials(account) }}</span>
                <span v-if="account.name" class="profile-main-btn__name">{{ account.name }}</span>
                <VIcon icon="tabler-chevron-down" size="16" class="profile-main-btn__arrow" />
              </button>
            </template>

            <VList class="settings-menu-list pa-2" style="border-radius: 12px">
              <!-- Who is signed in -->
              <div class="account-summary">
                <span class="account-circle account-circle--large">{{ accountInitials(account) }}</span>
                <div class="account-summary__text">
                  <div class="account-summary__name">{{ account.name }}</div>
                  <div class="account-summary__email" dir="ltr">{{ account.email }}</div>
                </div>
              </div>
              <VDivider class="my-2" />

              <!-- Showroom Options for Sellers -->
              <VListItem
                v-if="isSeller"
                to="/seller/dashboard"
                color="primary"
                rounded="lg"
                class="mb-1"
              >
                <template #prepend>
                  <VIcon icon="tabler-building-store" size="20" class="me-2 text-primary" />
                </template>
                <VListItemTitle class="font-weight-bold text-primary">
                  {{ locale === 'ar' ? 'لوحة تحكم المعرض' : 'Showroom Dashboard' }}
                </VListItemTitle>
              </VListItem>

              <!-- User Options -->
              <VListItem
                to="/user/profile"
                color="primary"
                rounded="lg"
                class="mb-1"
              >
                <template #prepend>
                  <VIcon icon="tabler-user-circle" size="20" class="me-2" />
                </template>
                <VListItemTitle class="font-weight-bold">{{ t('profile') }}</VListItemTitle>
              </VListItem>

              <VListItem
                color="error"
                rounded="lg"
                class="mb-1 text-error"
                @click="logout"
              >
                <template #prepend>
                  <VIcon icon="tabler-logout" size="20" class="me-2" />
                </template>
                <VListItemTitle class="font-weight-bold">{{ t('logout') }}</VListItemTitle>
              </VListItem>

              <VDivider class="my-2" />

              <!-- Language Section -->
              <div class="px-3 py-1 text-caption font-weight-bold text-uppercase opacity-60">
                {{ t('language') }}
              </div>
              <VListItem
                v-for="lang in safeLangConfig"
                :key="lang.i18nLang"
                :value="lang.i18nLang"
                :active="locale === lang.i18nLang"
                color="primary"
                rounded="lg"
                class="mb-1"
                @click="locale = lang.i18nLang"
              >
                <template #prepend>
                  <VIcon
                    :icon="locale === lang.i18nLang ? 'tabler-circle-check-filled' : 'tabler-circle'"
                    size="18"
                    class="me-2"
                  />
                </template>
                <VListItemTitle>{{ lang.label }}</VListItemTitle>
              </VListItem>

              <VDivider class="my-2" />

              <!-- Theme Section -->
              <div class="px-3 py-1 text-caption font-weight-bold text-uppercase opacity-60">
                {{ t('theme') }}
              </div>

              <VListItem
                :active="configStore.theme === 'amberLight'"
                color="primary"
                rounded="lg"
                class="mb-1"
                @click="configStore.theme = 'amberLight'"
              >
                <template #prepend>
                  <span class="theme-swatch theme-swatch--amber me-2" />
                </template>
                <VListItemTitle>{{ t('amberLight') }}</VListItemTitle>
              </VListItem>

              <VListItem
                :active="configStore.theme === 'emberDark'"
                color="primary"
                rounded="lg"
                @click="configStore.theme = 'emberDark'"
              >
                <template #prepend>
                  <span class="theme-swatch theme-swatch--ember me-2" />
                </template>
                <VListItemTitle>{{ t('emberDark') }}</VListItemTitle>
              </VListItem>
            </VList>
          </VMenu>
        </template>
      </VAppBar>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.nav-links-pill {
  flex: 1 1 auto;
  justify-content: space-evenly;
  gap: 4px;
  padding: 4px;
  margin-inline: clamp(0px, 2vw, 32px);
  border-radius: 99px;
}

.nav-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 1.05rem;
  font-weight: 750;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  padding: 7px clamp(8px, 1.3vw, 18px);
  border-radius: 99px;
  border: 1px solid transparent;
  white-space: nowrap;
  height: 42px;
}

@media (max-width: 1279px) {
  .nav-links-pill {
    gap: 0;
    margin-inline: 0;
  }

  .nav-link {
    padding-inline: 4px;
    font-size: 0.88rem;
  }
}

.active-link {
  color: #fff !important;
  background: linear-gradient(
    135deg,
    rgba(255, 107, 0, 0.24) 0%,
    rgba(255, 62, 29, 0.12) 100%
  ) !important;
  border-color: rgba(255, 107, 0, 0.55) !important;
  box-shadow:
    0 4px 15px rgba(255, 107, 0, 0.25),
    inset 0 0 8px rgba(255, 107, 0, 0.1) !important;
  text-shadow: 0 0 8px rgba(255, 255, 255, 0.2);
}

/* is-light-theme navbar links style */
.is-light-theme {
  .nav-link {
    &:not(:hover):not(.active-link) {
      color: rgba(47, 43, 61, 0.9) !important;
      font-weight: 800;
    }
    &:hover:not(.active-link) {
      color: #ff6b00 !important;
      background: rgba(255, 107, 0, 0.1);
      border-color: rgba(255, 107, 0, 0.2);
      transform: translateY(-1px);
    }
  }
  .active-link {
    color: #ff6b00 !important;
  }
  .settings-toggle-btn {
    color: rgba(47, 43, 61, 0.9) !important;
    &:hover {
      background: rgba(47, 43, 61, 0.08);
    }
  }
}

/* Account button */
.account-circle {
  display: inline-grid;
  flex-shrink: 0;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: linear-gradient(135deg, #ff6b00 0%, #ff3e1d 100%);
  color: #fff;
  font-size: 0.8rem;
  font-weight: 800;
  line-height: 1;
  place-items: center;
}

.account-circle--small {
  width: 28px;
  height: 28px;
  font-size: 0.7rem;
}

.account-circle--large {
  width: 42px;
  height: 42px;
  font-size: 0.95rem;
}

.profile-main-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 44px;
  padding: 4px;
  padding-inline-end: 12px;
  border: 1px solid rgba(255, 107, 0, 0.4);
  border-radius: 999px;
  background: rgba(255, 107, 0, 0.1);
  color: inherit;
  cursor: pointer;
  font-family: inherit;
  transition: background-color 0.2s ease, border-color 0.2s ease;

  &:hover,
  &[aria-expanded="true"] {
    border-color: rgba(255, 107, 0, 0.8);
    background: rgba(255, 107, 0, 0.18);
  }

  &:focus-visible {
    outline: 2px solid #ff6b00;
    outline-offset: 2px;
  }

  &[aria-expanded="true"] .profile-main-btn__arrow {
    transform: rotate(180deg);
  }
}

.profile-main-btn__name {
  overflow: hidden;
  max-width: 110px;
  font-size: 0.9rem;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.profile-main-btn__arrow {
  opacity: 0.7;
  transition: transform 0.2s ease;
}

@media (max-width: 1279px) {
  .profile-main-btn {
    gap: 0;
    padding-inline-end: 4px;
  }

  .profile-main-btn__name,
  .profile-main-btn__arrow {
    display: none;
  }
}

.account-summary {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px;
}

.account-summary__text {
  min-width: 0;
}

.account-summary__name {
  overflow: hidden;
  font-weight: 800;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.account-summary__email {
  overflow: hidden;
  font-size: 0.8rem;
  opacity: 0.65;
  text-align: start;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* is-dark-theme navbar links style */
.is-dark-theme {
  .nav-link {
    &:not(:hover):not(.active-link) {
      color: rgba(255, 255, 255, 0.8) !important;
    }
    &:hover:not(.active-link) {
      color: #ff6b00 !important;
      background: rgba(255, 107, 0, 0.08);
      border-color: rgba(255, 107, 0, 0.2);
      transform: translateY(-1px);
    }
  }
  .settings-toggle-btn {
    color: rgba(255, 255, 255, 0.8) !important;
    &:hover {
      background: rgba(255, 255, 255, 0.08);
    }
  }
}

.app-bar-light {
  border: 1px solid rgba(47, 43, 61, 0.1) !important;
  border-radius: 99px !important;
  background-color: rgba(255, 255, 255, 0.88) !important;
  backdrop-filter: blur(22px) !important;
  box-shadow:
    0 12px 34px rgba(47, 43, 61, 0.09),
    inset 0 1px 0 rgba(255, 255, 255, 0.8) !important;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.app-bar-dark {
  border: 1px solid rgba(255, 255, 255, 0.11) !important;
  border-radius: 99px !important;
  background-color: rgba(13, 17, 28, 0.78) !important;
  backdrop-filter: blur(22px) !important;
  box-shadow:
    0 14px 36px rgba(0, 0, 0, 0.38),
    inset 0 1px 0 rgba(255, 255, 255, 0.08) !important;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.app-bar-scrolled {
  border: 1px solid rgba(255, 107, 0, 0.15) !important;
  border-radius: 99px !important;
  background-color: rgba(15, 17, 26, 0.85) !important;
  backdrop-filter: blur(20px) !important;
  box-shadow:
    0 15px 35px rgba(0, 0, 0, 0.4),
    0 0 15px rgba(255, 107, 0, 0.05) !important;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
.is-light-theme.app-bar-scrolled {
  border: 1px solid rgba(255, 107, 0, 0.15) !important;
  background-color: rgba(255, 255, 255, 0.95) !important;
  box-shadow:
    0 15px 35px rgba(47, 43, 61, 0.1),
    0 0 15px rgba(255, 107, 0, 0.05) !important;
}

.brand-logo-link {
  display: inline-flex !important;
  align-items: center !important;
  gap: 8px !important;
  direction: ltr !important;
  text-decoration: none !important;
  flex-shrink: 0 !important;
}

.navbar-logo-badge {
  width: 38px;
  height: 38px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 11px;
  overflow: hidden;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.15);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  background: rgba(var(--v-theme-surface), 0.9);
  border: 1px solid rgba(var(--v-theme-primary), 0.25);
  padding: 2px;
  flex-shrink: 0;

  &:hover {
    transform: scale(1.08) rotate(4deg);
    border-color: rgba(var(--v-theme-primary), 0.6);
  }

  @media (max-width: 600px) {
    width: 28px !important;
    height: 28px !important;
    border-radius: 8px !important;
  }
}

.navbar-logo-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 7px;
}

.app-logo-title {
  font-size: 1.5rem;
  font-weight: 900;
  letter-spacing: -0.5px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  display: inline-flex;
  align-items: center;
  direction: ltr !important;
  unicode-bidi: isolate;

  .logo-brand-text {
    transition: color 0.3s ease;
  }
  .logo-accent-text {
    color: #FF6B00 !important;
    text-shadow: 0 0 12px rgba(255, 107, 0, 0.3);
  }

  &:hover {
    transform: scale(1.04);
  }

  @media (max-width: 600px) {
    font-size: 1.15rem !important;
  }
}

.is-dark-theme .app-logo-title .logo-brand-text {
  color: #FFFFFF !important;
}

.is-light-theme .app-logo-title .logo-brand-text {
  color: #0F172A !important;
}

.logo-title-wrapper {
  flex-shrink: 0;
}

.auth-main-btn {
  font-weight: 800 !important;
  letter-spacing: 0.5px !important;
  text-transform: none !important;
  height: 42px !important;
  padding-inline: 22px !important;
  background: linear-gradient(135deg, #ff6b00 0%, #ff3e1d 100%) !important;
  color: white !important;
  border-radius: 99px !important;
  box-shadow: 0 4px 15px rgba(255, 107, 0, 0.3) !important;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 25px rgba(255, 107, 0, 0.55) !important;
  }

  @media (max-width: 600px) {
    height: 36px !important;
    padding-inline: 10px !important;
    font-size: 0.82rem !important;
    white-space: nowrap !important;
    flex-shrink: 0 !important;
  }
}

.auth-btn-icon {
  @media (max-width: 600px) {
    font-size: 16px !important;
    margin-inline-end: 4px !important;
  }
}

.logout-btn {
  transition: all 0.2s ease;
  &:hover {
    transform: scale(1.1);
  }
  @media (max-width: 600px) {
    width: 32px !important;
    height: 32px !important;
  }
}

/* Keep top area seamless behind floating navbar pill */
.front-page-navbar::after {
  content: none;
}
</style>

<style lang="scss">
.front-page-navbar {
  .v-toolbar__content {
    padding-inline: 24px !important;
    height: 64px !important;

    @media (max-width: 600px) {
      padding-inline: 10px !important;
      height: 54px !important;
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      overflow: hidden !important;
    }
  }

  .v-toolbar {
    inset-inline: 0 !important;
    margin-block-start: 0.75rem !important;
    margin-inline: auto !important;
    width: min(1308px, calc(100% - 32px)) !important;
    max-inline-size: 1308px !important;
    transition:
      transform 0.34s cubic-bezier(0.22, 1, 0.36, 1),
      opacity 0.28s ease,
      background-color 0.3s ease,
      box-shadow 0.3s ease,
      border-color 0.3s ease !important;

    &.app-bar-hidden {
      transform: translateY(-140%) !important;
      opacity: 0 !important;
      pointer-events: none !important;
    }

    @media (max-width: 960px) {
      width: calc(100% - 28px) !important;
      max-inline-size: calc(100% - 28px) !important;
    }

    @media (max-width: 600px) {
      margin-block-start: 0.5rem !important;
      max-inline-size: calc(100% - 16px) !important;
      width: calc(100% - 16px) !important;
    }
  }
}

#navigation-drawer-close-btn {
  position: absolute;
  cursor: pointer;
  inset-block-start: 0.5rem;
  inset-inline-end: 1rem;
}

/* ✅ Mobile Nav Drawer Styles */
.mobile-drawer-link {
  display: flex;
  align-items: center;
  padding: 10px 16px;
  border-radius: 14px;
  color: rgba(var(--v-theme-on-surface), 0.85);
  text-decoration: none;
  font-size: 0.95rem;
  transition: all 0.25s ease;
  border: 1px solid transparent;

  &:hover {
    background: rgba(var(--v-theme-primary), 0.08);
    color: rgba(var(--v-theme-primary), 1);
  }
}

.active-drawer-link {
  background: linear-gradient(135deg, rgba(255, 107, 0, 0.15) 0%, rgba(255, 62, 29, 0.08) 100%) !important;
  color: #ff6b00 !important;
  border-color: rgba(255, 107, 0, 0.3) !important;
  box-shadow: 0 4px 15px rgba(255, 107, 0, 0.15);
}

.drawer-settings-card {
  background: rgba(var(--v-theme-on-surface), 0.02);
  border-color: rgba(var(--v-border-color), 0.12) !important;
}

/* Segmented control for drawer settings */
.drawer-segmented-group {
  display: flex;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  padding: 3px;
  gap: 4px;
}

.drawer-segmented-btn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 6px 10px;
  border-radius: 9px;
  border: none;
  background: transparent;
  color: rgba(var(--v-theme-on-surface), 0.7);
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;

  &.is-active {
    background: linear-gradient(135deg, #ff6b00 0%, #ff3e1d 100%);
    color: #ffffff !important;
    font-weight: 800;
    box-shadow: 0 2px 8px rgba(255, 107, 0, 0.35);
  }
}

.drawer-segmented-group--grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.theme-swatch {
  width: 15px;
  height: 15px;
  border-radius: 50%;
  display: inline-block;
  flex-shrink: 0;
  border: 1.5px solid rgba(255, 255, 255, 0.45);
}

.theme-swatch--amber {
  background: linear-gradient(135deg, #FFF3E8 0%, #FF6B00 100%);
  border-color: rgba(255, 107, 0, 0.5);
}

.theme-swatch--ember {
  background: linear-gradient(135deg, #240D09 0%, #FF3E1D 100%);
  border-color: rgba(255, 107, 0, 0.55);
}

.v-theme--amberLight .front-page-navbar .v-toolbar {
  background-color: rgba(255, 250, 245, 0.92) !important;
  border-color: rgba(255, 107, 0, 0.2) !important;
  box-shadow: 0 12px 34px rgba(124, 60, 20, 0.08) !important;
}

.v-theme--emberDark .front-page-navbar .v-toolbar {
  background-color: rgba(24, 12, 9, 0.86) !important;
  border-color: rgba(255, 107, 0, 0.24) !important;
  box-shadow: 0 14px 36px rgba(8, 2, 1, 0.55) !important;
}

.app-bar-compare-mode {
  border-color: rgba(56, 189, 248, 0.65) !important;
  box-shadow: 0 8px 30px rgba(14, 165, 233, 0.25) !important;
}

.navbar-compare-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 999px;
  background: linear-gradient(135deg, #0284c7, #06b6d4);
  color: #fff;
  font-size: 0.74rem;
  font-weight: 900;
  letter-spacing: 0.04em;
  box-shadow: 0 4px 14px rgba(14, 165, 233, 0.45);
}

.navbar-compare-chip__dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #fde047;
  animation: navComparePulse 1.4s infinite;
}

@keyframes navComparePulse {
  0% { box-shadow: 0 0 0 0 rgba(253, 224, 71, 0.9); }
  70% { box-shadow: 0 0 0 7px rgba(253, 224, 71, 0); }
  100% { box-shadow: 0 0 0 0 rgba(253, 224, 71, 0); }
}
</style>
