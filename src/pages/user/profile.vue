<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'

import userApi from '@/api/userApi.js'
import authSellerApi from '@/api/seller/authSellerApi.js'
import { useSellerAuth } from '@/stores/sellerAuth'
import { useUserAuth } from '@/stores/userAuth'
import { accountInitials, currentAccount, saveAccountData } from '@/utils/account.js'
import CarsSection from '@/views/front-pages/landing-page/cars-section.vue'

definePage({ meta: { layout: 'front', public: false } })

const router = useRouter()
const { t, locale } = useI18n({ useScope: 'global' })

const activeTab = ref('my-cars') // 'my-cars', 'account-details', 'shortcuts'
const loadingProfile = ref(false)
const savingProfile = ref(false)
const profileError = ref('')
const successMessage = ref('')

const { type: accountType, data: cachedUser } = currentAccount()
const isSeller = accountType === 'seller'

const me = ref(cachedUser)

const form = ref({
  name: cachedUser?.name || '',
  phone: cachedUser?.phone || '',
  email: cachedUser?.email || '',
})

const ensureAuth = () => {
  if (currentAccount().type) return true
  router.push('/login')
  return false
}

const normalizeMe = (res) => {
  const d = res?.data?.data ?? res?.data ?? {}
  return d.user ?? d.seller ?? d
}

const loadMe = async () => {
  if (!ensureAuth()) return

  if (!me.value) {
    loadingProfile.value = true
  }
  profileError.value = ''

  try {
    let u = null
    try {
      const res = isSeller ? await authSellerApi.getMe() : await userApi.me()
      u = normalizeMe(res)
    } catch (apiErr) {
      console.warn('Loading the profile failed, falling back to cached data', apiErr)
    }

    // The session may have just expired
    if (!ensureAuth()) return

    if (!u?.id) {
      u = currentAccount().data
    }

    if (u) {
      me.value = u
      form.value = {
        name: u.name ?? form.value.name ?? '',
        phone: u.phone ?? form.value.phone ?? '',
        email: u.email ?? form.value.email ?? '',
      }
      storeAccount(u)
    } else {
      profileError.value = locale.value === 'ar' ? 'تعذّر تحميل بيانات المستخدم' : 'Could not load user data'
    }
  } catch (e) {
    console.error(e)
    if (!me.value) {
      profileError.value = locale.value === 'ar' ? 'فشل تحميل بيانات الملف الشخصي' : 'Failed to load profile'
    }
  } finally {
    loadingProfile.value = false
  }
}

// Keep the saved login data and the navbar in step with the profile
const storeAccount = (data) => {
  saveAccountData(data)
  if (isSeller) {
    const store = useSellerAuth()
    store.seller = data
    store.user = data
  } else {
    useUserAuth().user = data
  }
}

// A showroom and a user can share the same id, so each account type saves through its own endpoint
const updateAccount = async (payload) => {
  const res = isSeller
    ? await authSellerApi.updateProfile(payload)
    : await userApi.update(me.value.id, payload)

  me.value = { ...me.value, ...normalizeMe(res) }
  storeAccount(me.value)
}

const showSuccess = (message) => {
  successMessage.value = message
  setTimeout(() => { successMessage.value = '' }, 4000)
}

const saveProfile = async () => {
  if (!ensureAuth()) return
  if (!me.value?.id) return

  savingProfile.value = true
  profileError.value = ''
  successMessage.value = ''

  try {
    await updateAccount({
      name: String(form.value.name || '').trim(),
      phone: String(form.value.phone || '').trim(),
    })

    showSuccess(locale.value === 'ar' ? 'تم حفظ التغييرات بنجاح!' : 'Profile updated successfully!')
  } catch (e) {
    console.error(e)
    profileError.value = locale.value === 'ar' ? 'فشل حفظ التغييرات' : 'Failed to save profile'
  } finally {
    savingProfile.value = false
  }
}

// Cars belong to showroom accounts only; `filter[user_id]` returns favorites, not listings
const myCarsParams = computed(() => {
  if (!isSeller || !me.value?.id) return null
  return {
    'filter[seller_id]': me.value.id,
    sort: '-created_at',
  }
})

const handleLogout = async () => {
  if (localStorage.getItem('seller_token')) await useSellerAuth().logout()
  if (localStorage.getItem('user_token')) await useUserAuth().logout()
  router.push('/login')
}

const refreshAll = async () => {
  await loadMe()
}

onMounted(refreshAll)
</script>

<template>
  <section class="profile-page py-8">
    <VContainer>
      <!-- Loading State -->
      <div v-if="loadingProfile && !me" class="py-16 text-center">
        <VProgressCircular indeterminate color="primary" size="50" class="mb-4" />
        <div class="text-subtitle-1 text-medium-emphasis">
          {{ locale === 'ar' ? 'جاري تحميل الملف الشخصي...' : 'Loading Profile...' }}
        </div>
      </div>

      <!-- Error / Fallback State if not loaded and no user -->
      <div v-else-if="!me" class="py-16 text-center">
        <VIcon icon="tabler-alert-triangle" size="64" color="warning" class="mb-4" />
        <h2 class="text-h4 font-weight-bold mb-2 text-high-emphasis">
          {{ locale === 'ar' ? 'تعذّر تحميل بيانات الحساب' : 'Unable to load profile' }}
        </h2>
        <p class="text-body-1 text-medium-emphasis mb-6">
          {{ profileError || (locale === 'ar' ? 'يرجى تسجيل الدخول مجدداً لعرض ملفك الشخصي' : 'Please log in again to view your profile') }}
        </p>
        <div class="d-flex align-center justify-center gap-4">
          <VBtn color="primary" rounded="pill" @click="loadMe" class="px-6 font-weight-bold">
            <VIcon icon="tabler-refresh" size="18" class="me-2" />
            {{ locale === 'ar' ? 'إعادة المحاولة' : 'Try Again' }}
          </VBtn>
          <VBtn variant="tonal" rounded="pill" to="/login" class="px-6 font-weight-bold">
            <VIcon icon="tabler-login" size="18" class="me-2" />
            {{ locale === 'ar' ? 'تسجيل الدخول' : 'Sign In' }}
          </VBtn>
        </div>
      </div>

      <template v-else>
        <!-- Seller notification callout if showroom account -->
        <VAlert
          v-if="isSeller"
          variant="tonal"
          color="primary"
          class="mb-6 rounded-2xl border"
        >
          <div class="d-flex flex-column flex-sm-row align-start align-sm-center justify-space-between gap-3">
            <div class="d-flex align-center gap-2">
              <VIcon icon="tabler-building-store" size="24" color="primary" />
              <div>
                <span class="font-weight-bold d-block text-high-emphasis">
                  {{ locale === 'ar' ? 'أنت مسجل كمعرض سيارات معتمد' : 'You are logged in as a Showroom Partner' }}
                </span>
                <span class="text-caption text-medium-emphasis">
                  {{ locale === 'ar' ? 'يمكنك الوصول لكافة أدوات إدارة المعرض والمخزون والإعلانات المتقدمة.' : 'Access your full showroom tools, inventory, and listings dashboard.' }}
                </span>
              </div>
            </div>
            <VBtn
              size="small"
              color="primary"
              variant="elevated"
              to="/seller/dashboard"
              rounded="pill"
              class="font-weight-bold flex-shrink-0"
            >
              <VIcon icon="tabler-dashboard" size="16" class="me-1" />
              {{ locale === 'ar' ? 'لوحة تحكم المعرض' : 'Seller Dashboard' }}
            </VBtn>
          </div>
        </VAlert>

        <VAlert v-if="profileError" type="error" variant="tonal" class="mb-4" closable @click:close="profileError = ''">
          {{ profileError }}
        </VAlert>

        <VAlert v-if="successMessage" type="success" variant="tonal" class="mb-4">
          {{ successMessage }}
        </VAlert>

        <!-- Profile Header / Banner Card -->
        <VCard class="profile-header-card pa-6 rounded-3xl elevation-8 mb-8 border relative overflow-hidden">
          <div class="d-flex flex-column flex-md-row align-center align-md-start gap-6 relative z-1">
            <VAvatar size="110" color="primary" class="profile-avatar elevation-8 font-weight-black text-h3">
              <img v-if="me.store_logo" :src="me.store_logo" alt="" class="avatar-img" />
              <span v-else class="text-white">{{ accountInitials(me) }}</span>
            </VAvatar>

            <!-- User Info Summary -->
            <div class="flex-grow-1 text-center text-md-start">
              <div class="d-flex align-center justify-center justify-md-start gap-2 flex-wrap mb-2">
                <h1 class="text-h3 font-weight-black text-high-emphasis mb-0">
                  {{ me.name || 'User' }}
                </h1>
                <VChip color="success" size="small" variant="flat" class="font-weight-bold px-3">
                  <VIcon icon="tabler-shield-check" size="16" class="me-1" />
                  {{ locale === 'ar' ? 'حساب مفعّل' : 'Verified' }}
                </VChip>
                <VChip color="primary" variant="tonal" size="small" class="font-weight-bold">
                  ID: #{{ me.id }}
                </VChip>
              </div>

              <div class="d-flex align-center justify-center justify-md-start gap-4 flex-wrap text-subtitle-1 text-medium-emphasis mb-4">
                <span class="d-flex align-center gap-1">
                  <VIcon icon="tabler-mail" size="18" color="primary" /> {{ me.email }}
                </span>
                <span v-if="me.phone" class="d-flex align-center gap-1">
                  <VIcon icon="tabler-phone" size="18" color="primary" /> {{ me.phone }}
                </span>
              </div>

              <!-- Action Buttons -->
              <div class="d-flex align-center justify-center justify-md-start gap-3 flex-wrap">
                <VBtn color="primary" rounded="pill" to="/user/sell" class="px-6 font-weight-bold">
                  <VIcon icon="tabler-circle-plus" size="20" class="me-2" />
                  {{ locale === 'ar' ? 'عرض سيارة للبيع' : 'Sell Your Car' }}
                </VBtn>

                <VBtn variant="tonal" color="secondary" rounded="pill" @click="activeTab = 'account-details'" class="px-6 font-weight-bold">
                  <VIcon icon="tabler-user-edit" size="18" class="me-2" />
                  {{ locale === 'ar' ? 'تعديل البيانات' : 'Edit Profile' }}
                </VBtn>

                <VBtn v-if="!isSeller" variant="outlined" color="primary" rounded="pill" to="/user/favorites" class="px-5 font-weight-bold">
                  <VIcon icon="tabler-heart" size="18" class="me-2" />
                  {{ locale === 'ar' ? 'المفضلة' : 'Favorites' }}
                </VBtn>
              </div>
            </div>
          </div>
        </VCard>

        <!-- Quick Stats Overview Bar -->
        <VRow class="mb-8">
          <VCol cols="12" :sm="isSeller ? 6 : 4">
            <VCard class="stat-box pa-5 rounded-2xl border text-center h-100" elevation="4">
              <VAvatar color="primary" variant="tonal" size="48" class="mb-3">
                <VIcon icon="tabler-car" size="24" />
              </VAvatar>
              <div class="text-h4 font-weight-black text-high-emphasis mb-1">
                {{ locale === 'ar' ? 'إعلاناتي' : 'My Ads' }}
              </div>
              <div class="text-caption text-medium-emphasis">
                {{ locale === 'ar' ? 'السيارات المعروضة لحسابك' : 'Vehicles listed by you' }}
              </div>
            </VCard>
          </VCol>

          <VCol v-if="!isSeller" cols="12" sm="4">
            <VCard class="stat-box pa-5 rounded-2xl border text-center h-100 cursor-pointer" elevation="4" @click="router.push('/user/favorites')">
              <VAvatar color="error" variant="tonal" size="48" class="mb-3">
                <VIcon icon="tabler-heart" size="24" />
              </VAvatar>
              <div class="text-h4 font-weight-black text-high-emphasis mb-1">
                {{ locale === 'ar' ? 'المفضلة' : 'Favorites' }}
              </div>
              <div class="text-caption text-medium-emphasis">
                {{ locale === 'ar' ? 'عرض السيارات المحفوظة' : 'View saved cars' }}
              </div>
            </VCard>
          </VCol>

          <VCol cols="12" :sm="isSeller ? 6 : 4">
            <VCard class="stat-box pa-5 rounded-2xl border text-center h-100" elevation="4">
              <VAvatar color="success" variant="tonal" size="48" class="mb-3">
                <VIcon icon="tabler-user-check" size="24" />
              </VAvatar>
              <div class="text-h4 font-weight-black text-high-emphasis mb-1">
                {{ locale === 'ar' ? 'حساب نشط' : 'Active Account' }}
              </div>
              <div class="text-caption text-medium-emphasis">
                {{ locale === 'ar' ? 'جاهز لإضافة واستقبال العروض' : 'Ready to trade & buy' }}
              </div>
            </VCard>
          </VCol>
        </VRow>

        <!-- Main Content Tabs -->
        <VCard class="pa-6 rounded-3xl border elevation-6 mb-8">
          <!-- Tab Navigation Bar -->
          <div class="d-flex align-center gap-3 border-b pb-4 mb-6 flex-wrap">
            <VBtn
              :variant="activeTab === 'my-cars' ? 'flat' : 'tonal'"
              :color="activeTab === 'my-cars' ? 'primary' : 'secondary'"
              rounded="pill"
              class="font-weight-bold px-6"
              @click="activeTab = 'my-cars'"
            >
              <VIcon icon="tabler-car" size="20" class="me-2" />
              {{ locale === 'ar' ? 'سياراتي المعروضة (إعلاناتي)' : 'My Listed Cars' }}
            </VBtn>

            <VBtn
              :variant="activeTab === 'account-details' ? 'flat' : 'tonal'"
              :color="activeTab === 'account-details' ? 'primary' : 'secondary'"
              rounded="pill"
              class="font-weight-bold px-6"
              @click="activeTab = 'account-details'"
            >
              <VIcon icon="tabler-user" size="20" class="me-2" />
              {{ locale === 'ar' ? 'تعديل البيانات والملف' : 'Account Details' }}
            </VBtn>

            <VBtn
              :variant="activeTab === 'shortcuts' ? 'flat' : 'tonal'"
              :color="activeTab === 'shortcuts' ? 'primary' : 'secondary'"
              rounded="pill"
              class="font-weight-bold px-6"
              @click="activeTab = 'shortcuts'"
            >
              <VIcon icon="tabler-layout-grid" size="20" class="me-2" />
              {{ locale === 'ar' ? 'اختصارات سريعة' : 'Quick Shortcuts' }}
            </VBtn>
          </div>

          <!-- TAB 1: MY LISTED CARS -->
          <div v-if="activeTab === 'my-cars'" class="tab-content">
            <template v-if="isSeller">
              <div class="d-flex align-center justify-space-between mb-6 flex-wrap gap-4">
                <div>
                  <h3 class="text-h4 font-weight-black mb-1">
                    {{ locale === 'ar' ? 'سياراتي المعروضة للبيع' : 'My Listed Cars' }}
                  </h3>
                  <p class="text-body-2 text-medium-emphasis mb-0">
                    {{ locale === 'ar' ? 'الإعلانات المنشورة لمعرضك. الإعلانات اللي لسه تحت المراجعة هتلاقيها في لوحة التحكم.' : 'Your published listings. Listings still under review are in your dashboard.' }}
                  </p>
                </div>

                <VBtn color="primary" rounded="pill" to="/seller/cars/create" class="font-weight-bold">
                  <VIcon icon="tabler-plus" size="18" class="me-2" />
                  {{ locale === 'ar' ? 'إضافة سيارة جديدة' : 'Add New Car' }}
                </VBtn>
              </div>

              <CarsSection
                v-if="myCarsParams"
                embedded
                :title="locale === 'ar' ? 'إعلاناتي' : 'My Ads'"
                :subtitle="locale === 'ar' ? 'السيارات المنشورة من معرضك' : 'Cars published by your showroom'"
                :limit="12"
                :params="myCarsParams"
                viewAllTo="/seller/cars"
              />
            </template>

            <div v-else class="py-8 text-center">
              <VAvatar color="primary" variant="tonal" size="64" class="mb-4">
                <VIcon icon="tabler-building-store" size="32" />
              </VAvatar>
              <h3 class="text-h4 font-weight-black mb-2">
                {{ locale === 'ar' ? 'مفيش إعلانات على حسابك' : 'No listings on this account' }}
              </h3>
              <p class="text-body-1 text-medium-emphasis mb-6">
                {{ locale === 'ar'
                  ? 'نشر العربيات متاح دلوقتي لحسابات البائعين والمعارض. افتح حساب بائع وابدأ تعرض عربياتك.'
                  : 'Listing cars is currently available to seller and showroom accounts. Open a seller account to start.' }}
              </p>
              <VBtn color="primary" size="large" rounded="pill" to="/seller/register" class="font-weight-bold px-8">
                <VIcon icon="tabler-building-store" size="20" class="me-2" />
                {{ locale === 'ar' ? 'افتح حساب بائع' : 'Open a seller account' }}
              </VBtn>
            </div>
          </div>

          <!-- TAB 2: ACCOUNT DETAILS & EDIT -->
          <div v-else-if="activeTab === 'account-details'" class="tab-content max-w-700 mx-auto py-4">
            <h3 class="text-h4 font-weight-black mb-2 text-center">
              {{ locale === 'ar' ? 'تعديل البيانات الشخصية' : 'Edit Account Details' }}
            </h3>
            <p class="text-body-2 text-medium-emphasis text-center mb-6">
              {{ locale === 'ar' ? 'حدّث اسمك ورقم هاتفك' : 'Update your name and phone number' }}
            </p>

            <VForm @submit.prevent="saveProfile">
              <VRow>
                <VCol cols="12" sm="6">
                  <VTextField
                    v-model="form.name"
                    :label="locale === 'ar' ? 'الاسم بالكامل' : 'Full Name'"
                    variant="outlined"
                    prepend-inner-icon="tabler-user"
                    class="mb-3"
                  />
                </VCol>

                <VCol cols="12" sm="6">
                  <VTextField
                    v-model="form.phone"
                    :label="locale === 'ar' ? 'رقم الهاتف' : 'Phone Number'"
                    variant="outlined"
                    prepend-inner-icon="tabler-phone"
                    class="mb-3"
                  />
                </VCol>

                <VCol cols="12">
                  <VTextField
                    v-model="form.email"
                    :label="locale === 'ar' ? 'البريد الإلكتروني (غير قابل للتعديل)' : 'Email Address (Read Only)'"
                    variant="outlined"
                    prepend-inner-icon="tabler-mail"
                    disabled
                    class="mb-4"
                  />
                </VCol>
              </VRow>

              <div class="d-flex align-center justify-end gap-3 mt-4">
                <VBtn
                  color="primary"
                  size="large"
                  rounded="pill"
                  type="submit"
                  :loading="savingProfile"
                  class="px-8 font-weight-black"
                >
                  <VIcon icon="tabler-check" size="20" class="me-2" />
                  {{ locale === 'ar' ? 'حفظ التغيرات' : 'Save Changes' }}
                </VBtn>
              </div>
            </VForm>
          </div>

          <!-- TAB 3: QUICK SHORTCUTS -->
          <div v-else-if="activeTab === 'shortcuts'" class="tab-content py-4">
            <h3 class="text-h4 font-weight-black mb-6">
              {{ locale === 'ar' ? 'اختصارات وإجراءات سريعة' : 'Quick Actions & Shortcuts' }}
            </h3>

            <VRow>
              <VCol v-if="!isSeller" cols="12" sm="6" md="4">
                <VCard class="pa-6 rounded-2xl border text-center h-100 shortcut-card" elevation="4" to="/user/favorites">
                  <VAvatar color="error" variant="tonal" size="56" class="mb-4">
                    <VIcon icon="tabler-heart" size="28" />
                  </VAvatar>
                  <h4 class="text-h5 font-weight-black mb-2">{{ locale === 'ar' ? 'قائمة المفضلة' : 'My Favorites' }}</h4>
                  <p class="text-body-2 text-medium-emphasis mb-0">
                    {{ locale === 'ar' ? 'عرض كافة السيارات التي قمت بإضافتها للمفضلة' : 'View all cars saved to your favorite list' }}
                  </p>
                </VCard>
              </VCol>

              <VCol cols="12" sm="6" md="4">
                <VCard class="pa-6 rounded-2xl border text-center h-100 shortcut-card" elevation="4" to="/user/sell">
                  <VAvatar color="primary" variant="tonal" size="56" class="mb-4">
                    <VIcon icon="tabler-car-plus" size="28" />
                  </VAvatar>
                  <h4 class="text-h5 font-weight-black mb-2">{{ locale === 'ar' ? 'أضف سيارتك للبيع' : 'Sell Your Car' }}</h4>
                  <p class="text-body-2 text-medium-emphasis mb-0">
                    {{ locale === 'ar' ? 'قم بإضافة سيارة جديدة وعرضها للمشترين المهتمين' : 'List a new car and reach active buyers' }}
                  </p>
                </VCard>
              </VCol>

              <VCol v-if="isSeller" cols="12" sm="6" md="4">
                <VCard class="pa-6 rounded-2xl border text-center h-100 shortcut-card" elevation="4" to="/seller/dashboard">
                  <VAvatar color="amber" variant="tonal" size="56" class="mb-4">
                    <VIcon icon="tabler-dashboard" size="28" />
                  </VAvatar>
                  <h4 class="text-h5 font-weight-black mb-2">{{ locale === 'ar' ? 'لوحة تحكم المعرض' : 'Seller Dashboard' }}</h4>
                  <p class="text-body-2 text-medium-emphasis mb-0">
                    {{ locale === 'ar' ? 'إدارة العروض المتقدمة وإعلانات المعرض' : 'Advanced dashboard for showroom & sellers' }}
                  </p>
                </VCard>
              </VCol>

              <VCol cols="12" sm="6" md="4">
                <VCard class="pa-6 rounded-2xl border text-center h-100 shortcut-card" elevation="4" @click="handleLogout">
                  <VAvatar color="secondary" variant="tonal" size="56" class="mb-4">
                    <VIcon icon="tabler-logout" size="28" />
                  </VAvatar>
                  <h4 class="text-h5 font-weight-black mb-2">{{ locale === 'ar' ? 'تسجيل الخروج' : 'Log Out' }}</h4>
                  <p class="text-body-2 text-medium-emphasis mb-0">
                    {{ locale === 'ar' ? 'إنهاء الجلسة الحالية والاطمئنان على الأمان' : 'Safely log out of your current session' }}
                  </p>
                </VCard>
              </VCol>
            </VRow>
          </div>
        </VCard>
      </template>
    </VContainer>
  </section>
</template>

<style lang="scss" scoped>
.profile-page {
  min-height: 80vh;
}

.profile-header-card {
  background: linear-gradient(135deg, rgba(var(--v-theme-primary), 0.15), rgba(24, 30, 44, 0.85)) !important;
  backdrop-filter: blur(25px);
  border: 1px solid rgba(var(--v-theme-primary), 0.35) !important;

  &::before {
    content: '';
    position: absolute;
    top: -50%;
    right: -10%;
    width: 350px;
    height: 350px;
    background: radial-gradient(circle, rgba(var(--v-theme-primary), 0.25), transparent 70%);
    pointer-events: none;
  }
}

.profile-avatar {
  border: 3px solid rgba(var(--v-theme-primary), 0.6);
  background: linear-gradient(135deg, #FF6B00, #FF9F43) !important;
  overflow: hidden;
}

.avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.stat-box {
  background: rgba(22, 27, 38, 0.5) !important;
  backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.08) !important;
  transition: all 0.3s ease;

  &:hover {
    transform: translateY(-4px);
    border-color: rgba(var(--v-theme-primary), 0.35) !important;
  }
}

.shortcut-card {
  background: rgba(22, 27, 38, 0.4) !important;
  backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.08) !important;
  transition: all 0.3s ease;
  cursor: pointer;

  &:hover {
    transform: translateY(-6px);
    border-color: rgba(var(--v-theme-primary), 0.4) !important;
    background: rgba(30, 38, 54, 0.6) !important;
  }
}

:deep(.cars-section--embedded) { padding: 0 !important; }
:deep(.cars-section__container) { padding: 0 !important; }
:deep(.cars-section__header) { margin-bottom: 16px !important; }
</style>
