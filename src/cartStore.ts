import { getProductById, type Product } from './productStore'

const CART_STORAGE_KEY = 'dinoclass_cart'

export interface CartItem {
  productId: string
  addedAt: number
  selectedOption?: {
    name: string
    price: number
  }
}

// 초기 장바구니 로드
function loadCart(): CartItem[] {
  try {
    const data = localStorage.getItem(CART_STORAGE_KEY)
    if (data) return JSON.parse(data)
  } catch (e) {
    console.error('Failed to load cart', e)
  }
  return []
}

// 장바구니 저장
function saveCart(cart: CartItem[]) {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart))
  // 커스텀 이벤트를 발생시켜 다른 컴포넌트(예: 헤더)에서 장바구니 변경을 감지할 수 있게 함
  window.dispatchEvent(new Event('cartUpdated'))
}

export function getCartItems(): CartItem[] {
  return loadCart()
}

export async function getCartProducts(): Promise<(Product & { selectedOption?: { name: string; price: number } })[]> {
  const cart = loadCart()
  const products: (Product & { selectedOption?: { name: string; price: number } })[] = []
  let hasMissing = false
  
  for (const item of cart) {
    try {
      const p = await getProductById(item.productId)
      if (p) {
        products.push({ ...p, selectedOption: item.selectedOption })
      } else {
        hasMissing = true
      }
    } catch (e) {
      // If there's a network error, don't remove the item, but maybe log it
      console.error('Error fetching product for cart', e)
    }
  }

  // If some products no longer exist in the DB, remove them from local storage
  if (hasMissing) {
    const validIds = products.map(p => p.id)
    const validCart = cart.filter(item => validIds.includes(item.productId))
    saveCart(validCart)
  }

  return products
}

export function addToCart(productId: string, selectedOption?: { name: string; price: number }) {
  const cart = loadCart()
  // 이미 담겨있다면 리턴 (디지털 상품이므로 중복 불가)
  if (cart.find(c => c.productId === productId)) {
    return false // 이미 존재함
  }
  cart.push({ productId, addedAt: Date.now(), selectedOption })
  saveCart(cart)
  return true // 추가됨
}

export function removeFromCart(productId: string) {
  let cart = loadCart()
  cart = cart.filter(c => c.productId !== productId)
  saveCart(cart)
}

export function clearCart() {
  saveCart([])
}

export function getCartCount(): number {
  return loadCart().length
}
