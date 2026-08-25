import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArchiveIcon, BackpackIcon, BarChartIcon, CameraIcon, CheckIcon, ChevronLeftIcon, ChevronRightIcon, Cross2Icon, DrawingPinIcon, HeartFilledIcon, HeartIcon, HomeIcon, MagicWandIcon, MagnifyingGlassIcon, MinusIcon, Pencil2Icon, PersonIcon, PlusIcon, ReaderIcon, ReloadIcon, StarIcon, TrashIcon } from "@radix-ui/react-icons";
import { BottomSheet, Carousel, KeyboardInput, KeyboardTextarea, MobileScroll, useKeyboard } from "./mobile";
import { categories, foodCategories, initialState, loadState, normalizeIngredient, saveState, type AppState, type Category, type Dish, type FridgeItem, type Member, type Order } from "./family-data";

type Tab = "menu" | "orders" | "fridge" | "mine";
type Panel = "wheel" | "stats" | "manage" | "members" | "shopping" | "upload" | null;

const tabCopy: Record<Tab, { eyebrow: string; title: string }> = {
  menu: { eyebrow: "FAMILY MENU", title: "今天想吃什么？" },
  orders: { eyebrow: "DINNER NOTES", title: "家里的订单" },
  fridge: { eyebrow: "OUR FRIDGE", title: "冰箱里有什么？" },
  mine: { eyebrow: "LITTLE KITCHEN", title: "我的家庭厨房" },
};

export default function Prototype() {
  const keyboard = useKeyboard();
  const [data, setData] = useState<AppState>(loadState);
  const [tab, setTab] = useState<Tab>("menu");
  const [panel, setPanel] = useState<Panel>(null);
  const [category, setCategory] = useState<(typeof categories)[number]>("全部");
  const [search, setSearch] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [detailDish, setDetailDish] = useState<Dish | null>(null);
  const [editingDish, setEditingDish] = useState<Dish | null | undefined>(undefined);
  const [editingMember, setEditingMember] = useState<Member | null | undefined>(undefined);
  const [editingFridgeItem, setEditingFridgeItem] = useState<FridgeItem | null | undefined>(undefined);
  const [orderDetail, setOrderDetail] = useState<Order | null>(null);
  const [successOrder, setSuccessOrder] = useState<Order | null>(null);

  useEffect(() => saveState(data), [data]);

  const member = data.members.find((item) => item.id === data.selectedMemberId) ?? data.members[0];
  const currentCart = data.carts[member.id] ?? {};
  const currentFavorites = data.favorites[member.id] ?? [];
  const cartItems = useMemo(() => Object.entries(currentCart).flatMap(([dishId, qty]) => {
    const dish = data.dishes.find((item) => item.id === dishId);
    return dish && qty > 0 ? [{ dish, qty }] : [];
  }), [currentCart, data.dishes]);
  const cartCount = cartItems.reduce((sum, item) => sum + item.qty, 0);
  const cartTotal = cartItems.reduce((sum, item) => sum + item.dish.price * item.qty, 0);

  const filteredDishes = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data.dishes.filter((dish) => {
      const categoryMatch = category === "全部" || (category === "收藏" ? currentFavorites.includes(dish.id) : dish.category === category);
      const searchMatch = !query || dish.name.toLowerCase().includes(query) || dish.ingredients.some((item) => item.toLowerCase().includes(query));
      return categoryMatch && searchMatch;
    });
  }, [category, currentFavorites, data.dishes, search]);

  const switchTab = (next: Tab) => { keyboard.hide(); setPanel(null); setTab(next); };
  const selectMember = (memberId: string) => setData((state) => ({ ...state, selectedMemberId: memberId }));
  const adjustCart = (dishId: string, delta: number, memberId = member.id) => setData((state) => {
    const cart = { ...(state.carts[memberId] ?? {}) };
    const next = Math.max(0, (cart[dishId] ?? 0) + delta);
    if (next === 0) delete cart[dishId]; else cart[dishId] = next;
    return { ...state, carts: { ...state.carts, [memberId]: cart } };
  });
  const toggleFavorite = (dishId: string) => setData((state) => {
    const list = state.favorites[member.id] ?? [];
    const next = list.includes(dishId) ? list.filter((id) => id !== dishId) : [...list, dishId];
    return { ...state, favorites: { ...state.favorites, [member.id]: next } };
  });
  const placeOrder = (note: string, mealDate: string, mealType: Order["mealType"]) => {
    if (!cartItems.length) return;
    const order: Order = {
      id: `FM${Date.now().toString().slice(-8)}`, memberId: member.id,
      memberSnapshot: { name: member.name, avatar: member.avatar, color: member.color },
      items: cartItems.map(({ dish, qty }) => ({ dishId: dish.id, name: dish.name, image: dish.image, category: dish.category, price: dish.price, qty })),
      total: cartTotal, note: note.trim(), mealDate, mealType, status: "已提交", createdAt: new Date().toISOString(),
    };
    setData((state) => ({ ...state, orders: [order, ...state.orders], carts: { ...state.carts, [member.id]: {} } }));
    setCartOpen(false); setSuccessOrder(order);
  };
  const reorder = (order: Order) => setData((state) => {
    const cart = { ...(state.carts[state.selectedMemberId] ?? {}) };
    order.items.forEach((item) => { if (state.dishes.some((dish) => dish.id === item.dishId)) cart[item.dishId] = (cart[item.dishId] ?? 0) + item.qty; });
    return { ...state, carts: { ...state.carts, [state.selectedMemberId]: cart } };
  });
  const saveDish = (dish: Dish) => setData((state) => ({ ...state, dishes: state.dishes.some((item) => item.id === dish.id) ? state.dishes.map((item) => item.id === dish.id ? dish : item) : [dish, ...state.dishes] }));
  const deleteDish = (dish: Dish) => {
    if (!window.confirm(`删除“${dish.name}”？历史订单仍会保留这道菜。`)) return;
    setData((state) => ({ ...state, dishes: state.dishes.filter((item) => item.id !== dish.id), carts: Object.fromEntries(Object.entries(state.carts).map(([memberId, cart]) => { const next = { ...cart }; delete next[dish.id]; return [memberId, next]; })), favorites: Object.fromEntries(Object.entries(state.favorites).map(([memberId, list]) => [memberId, list.filter((id) => id !== dish.id)])) }));
  };
  const saveMember = (nextMember: Member) => setData((state) => {
    const exists = state.members.some((item) => item.id === nextMember.id);
    return { ...state, members: exists ? state.members.map((item) => item.id === nextMember.id ? nextMember : item) : [...state.members, nextMember], carts: exists ? state.carts : { ...state.carts, [nextMember.id]: {} }, favorites: exists ? state.favorites : { ...state.favorites, [nextMember.id]: [] } };
  });
  const deleteMember = (memberToDelete: Member) => {
    if (data.members.length <= 1) return window.alert("家里至少要保留一位点餐成员。");
    if (!window.confirm(`删除“${memberToDelete.name}”？TA的购物车和收藏也会一起移除。`)) return;
    setData((state) => { const carts = { ...state.carts }; const favorites = { ...state.favorites }; delete carts[memberToDelete.id]; delete favorites[memberToDelete.id]; const members = state.members.filter((item) => item.id !== memberToDelete.id); return { ...state, members, carts, favorites, selectedMemberId: state.selectedMemberId === memberToDelete.id ? members[0].id : state.selectedMemberId }; });
  };
  const saveFridgeItem = (item: FridgeItem) => setData((state) => {
    if (state.fridgeItems.some((entry) => entry.id === item.id)) return { ...state, fridgeItems: state.fridgeItems.map((entry) => entry.id === item.id ? item : entry) };
    const existing = state.fridgeItems.find((entry) => entry.normalizedName === item.normalizedName && entry.zone === item.zone);
    return { ...state, fridgeItems: existing ? state.fridgeItems.map((entry) => entry.id === existing.id ? { ...entry, quantity: entry.quantity + item.quantity } : entry) : [item, ...state.fridgeItems] };
  });
  const addShoppingItems = (dish: Dish, missing: string[]) => setData((state) => {
    const next = state.shoppingItems.map((item) => ({ ...item, sourceDishIds: [...item.sourceDishIds] }));
    missing.forEach((name) => { const existing = next.find((item) => normalizeIngredient(item.name) === normalizeIngredient(name) && !item.checked); if (existing) existing.sourceDishIds = Array.from(new Set([...existing.sourceDishIds, dish.id])); else next.push({ id: `shop-${Date.now()}-${name}`, name, checked: false, sourceDishIds: [dish.id] }); });
    return { ...state, shoppingItems: next };
  });

  const header = tabCopy[tab];
  return <div className="family-app">
    <header className="app-header"><div><span className="eyebrow">{header.eyebrow}</span><h1>{header.title}</h1></div><div className="header-member" style={{ "--member-color": member.color } as CSSProperties}><img src={member.avatar} alt={member.name} /><span>{member.name}在点菜</span></div></header>

    {tab === "menu" && <MenuTab data={data} member={member} cart={currentCart} favorites={currentFavorites} dishes={filteredDishes} category={category} search={search} onSearch={setSearch} onCategory={setCategory} onMember={selectMember} onAdjust={adjustCart} onFavorite={toggleFavorite} onDetail={setDetailDish} onWheel={() => setPanel("wheel")} onStats={() => setPanel("stats")} onFridge={() => switchTab("fridge")} onUpload={() => setPanel("upload")} onManage={() => setPanel("manage")} onMembers={() => setPanel("members")} />}
    {tab === "orders" && <OrdersTab orders={data.orders} onDetail={setOrderDetail} onReorder={(order) => { reorder(order); switchTab("menu"); }} onDelete={(order) => { if (window.confirm(`删除 ${order.memberSnapshot.name} 的这笔订单？`)) setData((state) => ({ ...state, orders: state.orders.filter((item) => item.id !== order.id) })); }} onClear={() => { if (data.orders.length && window.confirm("清空全部家庭订单？此操作无法撤销。")) setData((state) => ({ ...state, orders: [] })); }} onGoMenu={() => switchTab("menu")} />}
    {tab === "fridge" && <FridgeTab data={data} onAdd={() => setEditingFridgeItem(null)} onEdit={setEditingFridgeItem} onDelete={(id) => setData((state) => ({ ...state, fridgeItems: state.fridgeItems.filter((item) => item.id !== id) }))} onShop={addShoppingItems} onAddToCart={(dish) => adjustCart(dish.id, 1)} onOpenShopping={() => setPanel("shopping")} />}
    {tab === "mine" && <MineTab data={data} onPanel={setPanel} onReset={() => { if (window.confirm("恢复默认家庭菜单？当前订单、收藏和冰箱记录都会被清空。")) setData(initialState()); }} />}

    <nav className="bottom-nav" aria-label="主导航"><NavButton active={tab === "menu"} icon={<HomeIcon />} label="点菜" onClick={() => switchTab("menu")} /><NavButton active={tab === "orders"} icon={<ReaderIcon />} label="订单" badge={data.orders.length} onClick={() => switchTab("orders")} /><NavButton active={tab === "fridge"} icon={<ArchiveIcon />} label="冰箱" badge={data.fridgeItems.length} onClick={() => switchTab("fridge")} /><NavButton active={tab === "mine"} icon={<PersonIcon />} label="我的" onClick={() => switchTab("mine")} /></nav>
    {tab === "menu" && cartCount > 0 && <button className="cart-bar" onClick={() => setCartOpen(true)} aria-label={`打开${member.name}的购物车，共${cartCount}份`}><span className="cart-bowl"><BackpackIcon /><b>{cartCount}</b></span><span className="cart-copy"><small>{member.name}已经选好</small><strong>共 ¥{cartTotal}</strong></span><span className="checkout-label">去下单 <ChevronRightIcon /></span></button>}

    <CartSheet open={cartOpen} onOpenChange={setCartOpen} member={member} items={cartItems} total={cartTotal} onAdjust={adjustCart} onClear={() => { setData((state) => ({ ...state, carts: { ...state.carts, [member.id]: {} } })); setCartOpen(false); }} onSubmit={placeOrder} />
    <DishDetail dish={detailDish} favorite={detailDish ? currentFavorites.includes(detailDish.id) : false} quantity={detailDish ? currentCart[detailDish.id] ?? 0 : 0} member={member} onClose={() => setDetailDish(null)} onFavorite={toggleFavorite} onAdjust={adjustCart} />
    <DishFormSheet dish={editingDish} open={editingDish !== undefined} onOpenChange={(open) => !open && setEditingDish(undefined)} onSave={(dish) => { saveDish(dish); setEditingDish(undefined); }} />
    {editingMember !== undefined && <MemberFormSheet key={editingMember?.id ?? "new-member"} member={editingMember} onClose={() => setEditingMember(undefined)} onSave={(next) => { saveMember(next); setEditingMember(undefined); }} />}
    {editingFridgeItem !== undefined && <FridgeFormSheet key={editingFridgeItem?.id ?? "new-fridge-item"} item={editingFridgeItem} onClose={() => setEditingFridgeItem(undefined)} onSave={(item) => { saveFridgeItem(item); setEditingFridgeItem(undefined); }} onDelete={editingFridgeItem ? () => { setData((state) => ({ ...state, fridgeItems: state.fridgeItems.filter((entry) => entry.id !== editingFridgeItem.id) })); setEditingFridgeItem(undefined); } : undefined} />}
    <OrderDetailSheet order={orderDetail} onClose={() => setOrderDetail(null)} />

    {panel === "wheel" && <FullPanel title="幸运美食转盘" eyebrow="LUCKY PICK" onClose={() => setPanel(null)}><WheelPanel dishes={data.dishes} favorites={currentFavorites} onAdd={(dish) => adjustCart(dish.id, 1)} /></FullPanel>}
    {panel === "upload" && <FullPanel title="上传一道新菜" eyebrow="NEW FAMILY DISH" onClose={() => setPanel(null)}><QuickDishUpload onSave={(dish) => { saveDish(dish); setPanel(null); setCategory("全部"); setSearch(""); }} /></FullPanel>}
    {panel === "stats" && <FullPanel title="点菜统计" eyebrow="FAMILY FAVORITES" onClose={() => setPanel(null)}><StatsPanel data={data} /></FullPanel>}
    {panel === "manage" && <FullPanel title="编辑家庭菜单" eyebrow={`${data.dishes.length} DISHES`} onClose={() => setPanel(null)}><ManagePanel dishes={data.dishes} onAdd={() => setEditingDish(null)} onEdit={(dish) => setEditingDish(dish)} onDelete={deleteDish} /></FullPanel>}
    {panel === "members" && <FullPanel title="家庭成员" eyebrow="OUR FAMILY" onClose={() => setPanel(null)}><MembersPanel members={data.members} onAdd={() => setEditingMember(null)} onEdit={setEditingMember} onDelete={deleteMember} /></FullPanel>}
    {panel === "shopping" && <FullPanel title="采购清单" eyebrow="SHOPPING NOTE" onClose={() => setPanel(null)}><ShoppingPanel data={data} setData={setData} /></FullPanel>}

    {successOrder && <div className="success-layer" role="dialog" aria-modal="true" aria-label="订单提交成功"><div className="success-card"><button className="icon-button success-close" onClick={() => setSuccessOrder(null)} aria-label="关闭"><Cross2Icon /></button><div className="success-stamp"><CheckIcon /></div><span className="eyebrow">ORDER RECEIVED</span><h2>好嘞，等着开饭吧！</h2><p>{successOrder.memberSnapshot.name}点了 {successOrder.items.reduce((sum, item) => sum + item.qty, 0)} 份，家庭订单已经记下啦。</p><button className="primary-button" onClick={() => { setSuccessOrder(null); switchTab("orders"); }}>查看家庭订单</button></div></div>}
  </div>;
}

function MenuTab(props: { data: AppState; member: Member; cart: Record<string, number>; favorites: string[]; dishes: Dish[]; category: (typeof categories)[number]; search: string; onSearch: (value: string) => void; onCategory: (value: (typeof categories)[number]) => void; onMember: (id: string) => void; onAdjust: (id: string, delta: number) => void; onFavorite: (id: string) => void; onDetail: (dish: Dish) => void; onWheel: () => void; onStats: () => void; onFridge: () => void; onUpload: () => void; onManage: () => void; onMembers: () => void; }) {
  const keyboard = useKeyboard();
  return <MobileScroll className="content-scroll"><main className="menu-content">
    <section className="member-board"><div className="board-heading"><div><span>选择顾客</span><strong>今天是谁来点菜？</strong></div><button className="board-edit" onClick={props.onMembers}><Pencil2Icon /> 编辑成员</button></div><Carousel ariaLabel="选择家庭成员" className="member-carousel" contentClassName="member-track">{props.data.members.map((item) => { const count = Object.values(props.data.carts[item.id] ?? {}).reduce((sum, qty) => sum + qty, 0); return <button key={item.id} className={`member-chip ${item.id === props.member.id ? "active" : ""}`} style={{ "--member-color": item.color } as CSSProperties} onClick={() => props.onMember(item.id)}><span className="member-avatar"><img src={item.avatar} alt="" />{count > 0 && <b>{count}</b>}</span><strong>{item.name}</strong><small>{item.id === props.member.id ? "正在点菜" : `${count} 份`}</small></button>; })}</Carousel></section>
    <label className="search-box"><MagnifyingGlassIcon /><KeyboardInput value={props.search} onChange={(event) => props.onSearch(event.target.value)} onBlur={() => keyboard.hide()} onKeyDown={(event) => { if (event.key === "Enter") { keyboard.hide(); event.currentTarget.blur(); } }} placeholder="搜菜名或食材，比如番茄、鸡蛋" /><span>{props.data.dishes.length}</span></label>
    <section className="quick-grid"><button className="quick-card upload-card" onClick={props.onUpload}><span><CameraIcon /></span><div><small>图片 + 菜名</small><strong>上传新菜</strong></div><ChevronRightIcon /></button><button className="quick-card wheel-card" onClick={props.onWheel}><span><MagicWandIcon /></span><div><small>不知道吃什么</small><strong>幸运转盘</strong></div><ChevronRightIcon /></button><button className="quick-card fridge-card" onClick={props.onFridge}><span><ArchiveIcon /></span><div><small>看看现有食材</small><strong>冰箱配菜</strong></div><ChevronRightIcon /></button><button className="quick-card stats-card" onClick={props.onStats}><span><BarChartIcon /></span><div><small>家里的人气榜</small><strong>点菜统计</strong></div><ChevronRightIcon /></button></section>
    <section className="menu-browser"><aside className="category-sidebar"><strong>菜单</strong><nav aria-label="菜品分类">{categories.map((item) => <button key={item} className={item === props.category ? "active" : ""} onClick={() => props.onCategory(item)} aria-pressed={item === props.category}><span><CategorySideIcon category={item} /></span><b>{item}</b></button>)}</nav></aside><div className="menu-dishes"><div className="section-title"><div><span>今日菜单</span><h2>{props.category === "全部" ? "家里的拿手菜" : props.category}</h2></div><div className="menu-heading-actions"><small>{props.dishes.length} 道</small><button onClick={props.onManage}><Pencil2Icon /> 编辑</button></div></div><section className="dish-grid">{props.dishes.map((dish) => <DishCard key={dish.id} dish={dish} quantity={props.cart[dish.id] ?? 0} favorite={props.favorites.includes(dish.id)} onAdjust={props.onAdjust} onFavorite={props.onFavorite} onDetail={props.onDetail} />)}</section>{!props.dishes.length && <Empty title="这里还没有菜" copy="换个分类或搜索词试试，也可以去菜单管理添加一道。" icon={<MagnifyingGlassIcon />} />}</div></section>
  </main></MobileScroll>;
}

function CategorySideIcon({ category }: { category: (typeof categories)[number] }) {
  if (category === "全部") return <HomeIcon />;
  if (category === "主食") return <ReaderIcon />;
  if (category === "肉菜") return <StarIcon />;
  if (category === "鱼虾") return <DrawingPinIcon />;
  if (category === "蛋类") return <ArchiveIcon />;
  if (category === "素菜") return <BackpackIcon />;
  if (category === "汤粥") return <MagicWandIcon />;
  return <HeartIcon />;
}

function DishCard({ dish, quantity, favorite, onAdjust, onFavorite, onDetail }: { dish: Dish; quantity: number; favorite: boolean; onAdjust: (id: string, delta: number) => void; onFavorite: (id: string) => void; onDetail: (dish: Dish) => void }) {
  return <article className="dish-card"><button className="dish-picture" onClick={() => onDetail(dish)} aria-label={`查看${dish.name}`}><img src={dish.image} alt={dish.name} draggable={false} /></button><button className={`favorite-button ${favorite ? "active" : ""}`} onClick={() => onFavorite(dish.id)} aria-label={favorite ? `取消收藏${dish.name}` : `收藏${dish.name}`}>{favorite ? <HeartFilledIcon /> : <HeartIcon />}</button><div className="dish-copy"><span>{dish.category} · {dish.durationMinutes}分钟</span><h3>{dish.name}</h3><p>{dish.ingredients.slice(0, 3).join(" · ")}</p></div><div className="dish-bottom"><strong><small>¥</small>{dish.price}</strong>{quantity > 0 ? <Quantity value={quantity} onMinus={() => onAdjust(dish.id, -1)} onPlus={() => onAdjust(dish.id, 1)} /> : <button className="add-button" onClick={() => onAdjust(dish.id, 1)} aria-label={`加入${dish.name}`}><PlusIcon /></button>}</div></article>;
}

function OrdersTab({ orders, onDetail, onReorder, onDelete, onClear, onGoMenu }: { orders: Order[]; onDetail: (order: Order) => void; onReorder: (order: Order) => void; onDelete: (order: Order) => void; onClear: () => void; onGoMenu: () => void }) {
  return <MobileScroll className="content-scroll"><main className="orders-content">{orders.length > 0 && <div className="list-toolbar"><span>共 {orders.length} 笔家庭订单</span><button onClick={onClear}>清空记录</button></div>}{!orders.length ? <Empty tall title="还没有家庭订单" copy="先去菜单里选几道今天想吃的菜吧。" icon={<ReaderIcon />} action="去点菜" onAction={onGoMenu} /> : orders.map((order) => <article className="order-card" key={order.id} style={{ "--member-color": order.memberSnapshot.color } as CSSProperties}><header><div className="order-person"><img src={order.memberSnapshot.avatar} alt="" /><div><strong>{order.memberSnapshot.name}的订单</strong><span>{formatDate(order.createdAt)}</span></div></div><b>¥{order.total}</b></header><button className="order-main" onClick={() => onDetail(order)}><span className="order-images">{order.items.slice(0, 4).map((item) => <img key={item.dishId} src={item.image} alt="" />)}</span><span>{order.items.map((item) => `${item.name}×${item.qty}`).join("、")}</span><ChevronRightIcon /></button>{order.note && <blockquote>“{order.note}”</blockquote>}<footer><span className="status-pill">{order.status}</span><div><button className="text-danger" onClick={() => onDelete(order)}>删除</button><button className="outline-button" onClick={() => onReorder(order)}>再来一单</button></div></footer></article>)}</main></MobileScroll>;
}

const fridgeIngredientOptions = ["鸡蛋", "番茄", "猪肉", "豆腐", "鲜虾", "青菜", "鸡肉", "土豆", "牛肉", "鱼", "蘑菇", "玉米", "白菜", "胡萝卜", "茄子", "辣椒", "面条", "大米"];

function ingredientsRelated(left: string, right: string) {
  const a = normalizeIngredient(left); const b = normalizeIngredient(right);
  return Boolean(a && b && (a.includes(b) || b.includes(a)));
}

function FridgeTab({ data, onAdd, onEdit, onDelete, onShop, onAddToCart, onOpenShopping }: { data: AppState; onAdd: () => void; onEdit: (item: FridgeItem) => void; onDelete: (id: string) => void; onShop: (dish: Dish, missing: string[]) => void; onAddToCart: (dish: Dish) => void; onOpenShopping: () => void }) {
  const [fridgeOpen, setFridgeOpen] = useState(false);
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>([]);
  const [manualIngredients, setManualIngredients] = useState("");
  const stockedNames = data.fridgeItems.map((item) => item.name);
  const ingredientOptions = [...stockedNames, ...fridgeIngredientOptions].reduce<string[]>((list, name) => list.some((existing) => ingredientsRelated(existing, name)) ? list : [...list, name], []).slice(0, 24);
  const toggleIngredient = (name: string) => setSelectedIngredients((current) => current.some((item) => ingredientsRelated(item, name)) ? current.filter((item) => !ingredientsRelated(item, name)) : [...current, name]);
  const recommendManual = () => {
    const additions = manualIngredients.split(/[、,，\s]+/).map((item) => item.trim()).filter(Boolean);
    if (!additions.length) return;
    setSelectedIngredients((current) => Array.from(new Set([...current, ...additions])));
    setManualIngredients(""); setFridgeOpen(true);
  };
  const matches = selectedIngredients.length ? data.dishes.map((dish) => {
    const matched = selectedIngredients.filter((selected) => dish.ingredients.some((item) => ingredientsRelated(item, selected)));
    const missing = dish.ingredients.filter((item) => !selectedIngredients.some((selected) => ingredientsRelated(item, selected)) && !data.fridgeItems.some((stock) => ingredientsRelated(item, stock.name)));
    return { dish, matched, missing };
  }).filter((item) => item.matched.length > 0).sort((a, b) => (b.matched.length - a.matched.length) || (a.missing.length - b.missing.length) || (a.dish.price - b.dish.price)).slice(0, 10) : [];
  return <MobileScroll className="content-scroll"><main className="fridge-content">
    <section className="smart-fridge-card">
      <header className="smart-fridge-header"><div><span>INGREDIENT MATCH</span><h2>冰箱食材</h2></div><button onClick={onAdd}><PlusIcon /> 放食材</button></header>
      <div className={`smart-fridge-stage ${fridgeOpen ? "is-open" : "is-closed"}`}>
        <img src={fridgeOpen ? "/fridge/fridge-blue-open-v1.png" : "/fridge/fridge-blue-closed-v1.png"} alt={fridgeOpen ? "打开的蓝色双开门卡通冰箱" : "关闭的蓝色双开门卡通冰箱"} />
        {!fridgeOpen ? <button className="fridge-open-button" onClick={() => setFridgeOpen(true)} aria-label="打开冰箱选食材"><ArchiveIcon /><span>点击打开冰箱</span><small>看看今天能烧什么</small></button> : <>
          <button className="fridge-close-button" onClick={() => setFridgeOpen(false)} aria-label="关上冰箱"><Cross2Icon /></button>
          <div className="ingredient-grid" role="group" aria-label="点击食材推荐菜品">{ingredientOptions.map((name) => { const active = selectedIngredients.some((item) => ingredientsRelated(item, name)); const stockItem = data.fridgeItems.find((item) => ingredientsRelated(item.name, name)); return <div className={`ingredient-cell ${active ? "active" : ""}`} key={name}><button className="ingredient-select" aria-pressed={active} onClick={() => toggleIngredient(name)}><span>{name}</span>{stockItem && <small>{stockItem.quantity}{stockItem.unit}</small>}</button>{stockItem && <button className="ingredient-edit" onClick={() => onEdit(stockItem)} aria-label={`编辑${stockItem.name}`}><Pencil2Icon /></button>}</div>; })}</div>
        </>}
      </div>
      <p className="smart-fridge-hint">{fridgeOpen ? "点击冰箱里的食材，下面会自动推荐对应家常菜" : "打开冰箱，从现有食材出发决定今天吃什么"}</p>
      <div className="ingredient-recommend-input"><KeyboardInput value={manualIngredients} onChange={(event) => setManualIngredients(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") recommendManual(); }} placeholder="也可输入：鸡蛋、番茄、猪肉" /><button onClick={recommendManual}><MagnifyingGlassIcon /> 推荐</button></div>
      {selectedIngredients.length > 0 && <div className="selected-ingredients"><span>已选 {selectedIngredients.length}</span>{selectedIngredients.map((item) => <button key={item} onClick={() => toggleIngredient(item)}>{item}<Cross2Icon /></button>)}<button className="clear-selected" onClick={() => setSelectedIngredients([])}>清空</button></div>}
      {data.fridgeItems.length > 0 && <div className="fridge-stock-row"><strong>家里已有</strong><div>{data.fridgeItems.map((item) => <FridgeTag key={item.id} item={item} onEdit={onEdit} onDelete={onDelete} />)}</div></div>}
    </section>
    <div className="section-title"><div><span>SMART MATCH</span><h2>{selectedIngredients.length ? `找到 ${matches.length} 道可做的菜` : "点食材找菜谱"}</h2></div><button className="mini-shop" onClick={onOpenShopping}><BackpackIcon /> {data.shoppingItems.filter((item) => !item.checked).length}</button></div>
    {selectedIngredients.length ? matches.length ? <section className="match-list">{matches.map(({ dish, missing, matched }) => <article key={dish.id} className="match-card"><img src={dish.image} alt={dish.name} /><div><span className="ready">匹配：{matched.join("、")}</span><strong>{dish.name}</strong><small>{missing.length ? `家里还缺：${missing.slice(0, 3).join("、")}` : "现有食材已经齐全"}</small></div><div className="match-actions"><button className="cook-add" onClick={() => onAddToCart(dish)} aria-label={`把${dish.name}加入购物车`}><PlusIcon /> 点这道</button>{missing.length > 0 && <button className="shop-missing" onClick={() => onShop(dish, missing)}>补齐食材</button>}</div></article>)}</section> : <Empty title="还没有找到对应菜品" copy="试试少选一种食材，或先在菜单里新增家常菜。" icon={<MagnifyingGlassIcon />} /> : <Empty title="打开冰箱选食材" copy="可以多选组合，比如“番茄 + 鸡蛋”，系统会优先推荐匹配更多的菜。" icon={<ArchiveIcon />} />}
  </main></MobileScroll>;
}

function FridgeTag({ item, onEdit, onDelete }: { item: FridgeItem; onEdit: (item: FridgeItem) => void; onDelete: (id: string) => void }) { return <span className="fridge-tag"><button className="fridge-tag-main" onClick={() => onEdit(item)} aria-label={`编辑${item.name}`}><span>{item.name}</span><small>{item.quantity}{item.unit}</small><Pencil2Icon /></button><button className="fridge-tag-delete" onClick={() => onDelete(item.id)} aria-label={`移除${item.name}`}><Cross2Icon /></button></span>; }

function MineTab({ data, onPanel, onReset }: { data: AppState; onPanel: (panel: Panel) => void; onReset: () => void }) {
  return <MobileScroll className="content-scroll"><main className="mine-content"><section className="family-portrait"><div className="portrait-stack">{data.members.map((member) => <img key={member.id} src={member.avatar} alt={member.name} style={{ "--member-color": member.color } as CSSProperties} />)}</div><span>我们家的小厨房</span><strong>四个人，好好吃饭</strong><p>每一顿家常饭，都值得认真点菜。</p></section><section className="mine-grid"><button onClick={() => onPanel("manage")}><span className="icon custard"><Pencil2Icon /></span><div><strong>菜单管理</strong><small>{data.dishes.length} 道家庭菜</small></div><ChevronRightIcon /></button><button onClick={() => onPanel("members")}><span className="icon sky"><PersonIcon /></span><div><strong>家庭成员</strong><small>{data.members.length} 位点餐人</small></div><ChevronRightIcon /></button><button onClick={() => onPanel("stats")}><span className="icon mint"><BarChartIcon /></span><div><strong>点菜统计</strong><small>看看谁最会点</small></div><ChevronRightIcon /></button><button onClick={() => onPanel("wheel")}><span className="icon pink"><MagicWandIcon /></span><div><strong>幸运转盘</strong><small>今天交给运气</small></div><ChevronRightIcon /></button><button onClick={() => onPanel("shopping")}><span className="icon grape"><BackpackIcon /></span><div><strong>采购清单</strong><small>{data.shoppingItems.filter((item) => !item.checked).length} 项待购买</small></div><ChevronRightIcon /></button></section><button className="reset-button" onClick={onReset}><ReloadIcon /> 恢复默认家庭菜单</button></main></MobileScroll>;
}

function CartSheet({ open, onOpenChange, member, items, total, onAdjust, onClear, onSubmit }: { open: boolean; onOpenChange: (open: boolean) => void; member: Member; items: Array<{ dish: Dish; qty: number }>; total: number; onAdjust: (id: string, delta: number) => void; onClear: () => void; onSubmit: (note: string, mealDate: string, mealType: NonNullable<Order["mealType"]>) => void }) {
  const [note, setNote] = useState("");
  const [mealDate, setMealDate] = useState(() => new Date().toLocaleDateString("en-CA"));
  const [mealType, setMealType] = useState<NonNullable<Order["mealType"]>>(() => { const hour = new Date().getHours(); return hour < 10 ? "早餐" : hour < 15 ? "午餐" : hour < 21 ? "晚餐" : "宵夜"; });
  const count = items.reduce((sum, item) => sum + item.qty, 0);
  return <BottomSheet open={open} onOpenChange={onOpenChange} title={`${member.name}的购物车`} description="选好时间和口味，就等着家里开饭啦" snap={0.93}><div className="cart-checkout"><div className="cart-owner" style={{ "--member-color": member.color } as CSSProperties}><img src={member.avatar} alt="" /><span>{member.name}正在点菜</span><b>{count} 份</b></div><div className="cart-item-list">{items.map(({ dish, qty }) => <article className="cart-item-row" key={dish.id}><img src={dish.image} alt={dish.name} /><div><strong>{dish.name}</strong><small>¥{dish.price} × {qty}</small></div><Quantity value={qty} onMinus={() => onAdjust(dish.id, -1)} onPlus={() => onAdjust(dish.id, 1)} /></article>)}</div><div className="cart-schedule"><label className="field"><span>用餐日期</span><input type="date" value={mealDate} onChange={(event) => setMealDate(event.target.value)} /></label><label className="field"><span>用餐类型</span><select value={mealType} onChange={(event) => setMealType(event.target.value as NonNullable<Order["mealType"]>)}><option>早餐</option><option>午餐</option><option>晚餐</option><option>宵夜</option></select></label></div><label className="field cart-note"><span>口味备注</span><KeyboardTextarea rows={3} value={note} onChange={(event) => setNote(event.target.value)} placeholder="比如：少辣、不要葱，给小朋友小份一点" /></label><div className="cart-total-line"><span>共 {count} 份 · 家庭食材成本</span><strong>¥{total}</strong></div><div className="cart-actions"><button className="clear-cart-button" disabled={!items.length} onClick={() => { if (window.confirm(`清空${member.name}的购物车？`)) onClear(); }}>清空购物车</button><button className="submit-cart-button" disabled={!items.length || !mealDate} onClick={() => { onSubmit(note, mealDate, mealType); setNote(""); }}>提交订单</button></div></div></BottomSheet>;
}

function DishDetail({ dish, favorite, quantity, member, onClose, onFavorite, onAdjust }: { dish: Dish | null; favorite: boolean; quantity: number; member: Member; onClose: () => void; onFavorite: (id: string) => void; onAdjust: (id: string, delta: number) => void }) {
  if (!dish) return null; const warnings = [...dish.dietaryTags, ...dish.allergyTags];
  return <BottomSheet open onOpenChange={(open) => !open && onClose()} title={dish.name} description={`${dish.category} · ${dish.durationMinutes}分钟 · ${dish.difficulty}`} snap={0.8}><div className="detail-hero"><div className="detail-picture"><img src={dish.image} alt={dish.name} /></div><button className={favorite ? "active" : ""} onClick={() => onFavorite(dish.id)}>{favorite ? <HeartFilledIcon /> : <HeartIcon />}{favorite ? "已收藏" : "收藏"}</button></div><p className="detail-description">{dish.description}</p><div className="detail-facts"><span>辣度 {"●".repeat(dish.spicyLevel)}{"○".repeat(3 - dish.spicyLevel)}</span><span>家庭价 ¥{dish.price}</span></div><div className="ingredient-box"><span>需要食材</span><div>{dish.ingredients.map((item) => <b key={item}>{item}</b>)}</div></div>{warnings.length > 0 && <p className="warning-note">点菜提醒：{warnings.join("、")}。{member.name}如有忌口，请和掌勺人确认。</p>}<div className="detail-action"><span><small>{member.name}已选</small><strong>{quantity} 份</strong></span>{quantity > 0 ? <Quantity value={quantity} onMinus={() => onAdjust(dish.id, -1)} onPlus={() => onAdjust(dish.id, 1)} /> : <button className="primary-button" onClick={() => onAdjust(dish.id, 1)}>加入购物车</button>}</div></BottomSheet>;
}

function DishFormSheet({ dish, open, onOpenChange, onSave }: { dish: Dish | null | undefined; open: boolean; onOpenChange: (open: boolean) => void; onSave: (dish: Dish) => void }) { return <BottomSheet open={open} onOpenChange={onOpenChange} title={dish ? "编辑这道菜" : "添加一道新菜"} description="把家里的拿手菜收进菜单" snap={0.9}>{open && <DishForm dish={dish ?? null} onSave={onSave} />}</BottomSheet>; }

function QuickDishUpload({ onSave }: { onSave: (dish: Dish) => void }) {
  const [name, setName] = useState("");
  const [image, setImage] = useState("");
  const [category, setCategory] = useState<Category>("肉菜");
  const [price, setPrice] = useState("12");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const chooseImage = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("请选择图片文件");
    setLoading(true); setError("");
    try { setImage(await resizeUploadedImage(file)); } catch { setError("图片读取失败，请换一张试试"); }
    finally { setLoading(false); }
  };
  const submit = () => {
    if (!image) return setError("请先上传菜品绘图");
    if (!name.trim()) return setError("请填写这道菜的名字");
    const householdPrice = Math.max(0, Number(price) || 12);
    onSave({ id: `dish-upload-${Date.now()}`, name: name.trim(), image, category, price: householdPrice, description: "刚刚上传的家庭新菜，等着家人来点。", ingredients: ["自定义食材"], durationMinutes: 30, difficulty: "适中", spicyLevel: 0, dietaryTags: [], allergyTags: [] });
  };
  return <div className="quick-upload-panel"><button className={`upload-dropzone ${image ? "has-image" : ""}`} onClick={() => fileRef.current?.click()}><input ref={fileRef} hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => chooseImage(event.target.files?.[0])} />{image ? <img src={image} alt="新菜品预览" /> : <span><CameraIcon /><strong>{loading ? "正在读取图片…" : "点击上传菜品绘图"}</strong><small>支持 PNG、JPG、WEBP</small></span>}<b>{image ? "更换图片" : "选择图片"}</b></button><label className="field upload-name"><span>菜品名字 *</span><KeyboardInput value={name} onChange={(event) => { setName(event.target.value); setError(""); }} placeholder="例如：妈妈牌可乐鸡翅" /></label><div className="field-row"><label className="field"><span>放入分类</span><select value={category} onChange={(event) => setCategory(event.target.value as Category)}>{foodCategories.map((item) => <option key={item}>{item}</option>)}</select></label><label className="field"><span>家庭食材成本</span><KeyboardInput inputMode="numeric" value={price} onChange={(event) => setPrice(event.target.value)} /></label></div><p className="upload-tip"><StarIcon /> 保存后会立即出现在菜单最前面，还可以去“菜单管理”补充食材和做法。</p>{error && <p className="form-error">{error}</p>}<button className="primary-button" disabled={loading} onClick={submit}><PlusIcon /> 保存到家庭菜单</button></div>;
}

function resizeUploadedImage(file: File, maxSide = 900): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const source = new Image();
      source.onerror = reject;
      source.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(source.width, source.height));
        const canvas = document.createElement("canvas"); canvas.width = Math.round(source.width * scale); canvas.height = Math.round(source.height * scale);
        const context = canvas.getContext("2d"); if (!context) return reject(new Error("Canvas unavailable"));
        context.drawImage(source, 0, 0, canvas.width, canvas.height); resolve(canvas.toDataURL("image/webp", .88));
      };
      source.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function DishForm({ dish, onSave }: { dish: Dish | null; onSave: (dish: Dish) => void }) {
  const [name, setName] = useState(dish?.name ?? ""); const [price, setPrice] = useState(String(dish?.price ?? 18)); const [category, setCategory] = useState<Category>(dish?.category ?? "肉菜"); const [description, setDescription] = useState(dish?.description ?? "家里的味道，认真吃饭"); const [ingredients, setIngredients] = useState(dish?.ingredients.join("、") ?? ""); const [duration, setDuration] = useState(String(dish?.durationMinutes ?? 30)); const [difficulty, setDifficulty] = useState(dish?.difficulty ?? "适中"); const [spicy, setSpicy] = useState(String(dish?.spicyLevel ?? 0)); const [image, setImage] = useState(dish?.image ?? "/menu/dish-1.jpg"); const [error, setError] = useState(""); const fileRef = useRef<HTMLInputElement>(null);
  const submit = () => { const ingredientList = ingredients.split(/[、,，]/).map((item) => item.trim()).filter(Boolean); if (!name.trim()) return setError("请填写菜名"); if (!(Number(price) >= 0)) return setError("请填写正确价格"); if (!ingredientList.length) return setError("至少填写一种食材"); onSave({ id: dish?.id ?? `dish-custom-${Date.now()}`, name: name.trim(), category, price: Number(price), image, description: description.trim() || "家里的味道", ingredients: ingredientList, durationMinutes: Math.max(1, Number(duration) || 30), difficulty: difficulty as Dish["difficulty"], spicyLevel: Math.min(3, Math.max(0, Number(spicy))) as Dish["spicyLevel"], dietaryTags: dish?.dietaryTags ?? [], allergyTags: dish?.allergyTags ?? [] }); };
  return <div className="form-stack"><div className="image-picker"><img src={image} alt="菜品预览" /><button onClick={() => fileRef.current?.click()}><CameraIcon /> 选择照片</button><input ref={fileRef} hidden type="file" accept="image/*" onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => setImage(String(reader.result)); reader.readAsDataURL(file); }} /></div><label className="field"><span>菜名 *</span><KeyboardInput value={name} onChange={(event) => setName(event.target.value)} placeholder="比如：爸爸牌红烧肉" /></label><div className="field-row"><label className="field"><span>家庭价 *</span><KeyboardInput inputMode="numeric" value={price} onChange={(event) => setPrice(event.target.value)} /></label><label className="field"><span>分类 *</span><select value={category} onChange={(event) => setCategory(event.target.value as Category)}>{foodCategories.map((item) => <option key={item}>{item}</option>)}</select></label></div><label className="field"><span>主要食材 *</span><KeyboardInput value={ingredients} onChange={(event) => setIngredients(event.target.value)} placeholder="猪肉、土豆、葱" /></label><label className="field"><span>一句介绍</span><KeyboardInput value={description} onChange={(event) => setDescription(event.target.value)} /></label><div className="field-row triple"><label className="field"><span>分钟</span><KeyboardInput inputMode="numeric" value={duration} onChange={(event) => setDuration(event.target.value)} /></label><label className="field"><span>难度</span><select value={difficulty} onChange={(event) => setDifficulty(event.target.value as Dish["difficulty"])}><option>简单</option><option>适中</option><option>进阶</option></select></label><label className="field"><span>辣度</span><select value={spicy} onChange={(event) => setSpicy(event.target.value)}><option value="0">不辣</option><option value="1">微辣</option><option value="2">中辣</option><option value="3">很辣</option></select></label></div>{error && <p className="form-error">{error}</p>}<button className="primary-button" onClick={submit}>保存到家庭菜单</button></div>;
}

function MemberFormSheet({ member, onClose, onSave }: { member: Member | null; onClose: () => void; onSave: (member: Member) => void }) {
  const [name, setName] = useState(member?.name ?? ""); const [diet, setDiet] = useState(member?.dietaryTags.join("、") ?? ""); const [allergy, setAllergy] = useState(member?.allergyTags.join("、") ?? ""); const [avatar, setAvatar] = useState(member?.avatar ?? "/avatars/brother.png"); const [color, setColor] = useState(member?.color ?? "#a9dfc8"); const [error, setError] = useState(""); const avatarRef = useRef<HTMLInputElement>(null);
  const save = () => { if (!name.trim()) return setError("请填写成员称呼"); onSave({ id: member?.id ?? `member-${Date.now()}`, name: name.trim(), avatar, color, dietaryTags: splitTags(diet), allergyTags: splitTags(allergy), sortOrder: member?.sortOrder ?? Date.now() }); };
  return <BottomSheet open onOpenChange={(open) => !open && onClose()} title={member ? `编辑${member.name}` : "添加家庭成员"} description="头像、称呼、颜色和忌口都可以自由设置" snap={0.78}><div className="member-form-head" style={{ "--member-color": color } as CSSProperties}><img src={avatar} alt={name || "新成员"} /><button onClick={() => avatarRef.current?.click()}><CameraIcon /> 更换头像</button><input ref={avatarRef} hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={async (event) => { const file = event.target.files?.[0]; if (!file) return; try { setAvatar(await resizeUploadedImage(file, 360)); setError(""); } catch { setError("头像读取失败，请换一张试试"); } }} /></div><div className="form-stack"><div className="field-row member-name-row"><label className="field"><span>成员称呼 *</span><KeyboardInput value={name} onChange={(event) => { setName(event.target.value); setError(""); }} placeholder="例如：奶奶" /></label><label className="field color-field"><span>代表颜色</span><input type="color" value={color} onChange={(event) => setColor(event.target.value)} /></label></div><label className="field"><span>饮食偏好</span><KeyboardInput value={diet} onChange={(event) => setDiet(event.target.value)} placeholder="例如：少油、不吃辣" /></label><label className="field"><span>过敏提醒</span><KeyboardInput value={allergy} onChange={(event) => setAllergy(event.target.value)} placeholder="例如：花生、海鲜" /></label>{error && <p className="form-error">{error}</p>}<button className="primary-button" onClick={save}>{member ? "保存成员资料" : "加入家庭菜单"}</button></div></BottomSheet>;
}

function FridgeFormSheet({ item, onClose, onSave, onDelete }: { item: FridgeItem | null; onClose: () => void; onSave: (item: FridgeItem) => void; onDelete?: () => void }) {
  const [name, setName] = useState(item?.name ?? ""); const [quantity, setQuantity] = useState(String(item?.quantity ?? 1)); const [unit, setUnit] = useState(item?.unit ?? "份"); const [zone, setZone] = useState<"冷藏" | "冷冻">(item?.zone ?? "冷藏"); const [error, setError] = useState("");
  const submit = () => { if (!name.trim()) return setError("请填写食材名称"); if (!(Number(quantity) > 0)) return setError("数量要大于 0"); onSave({ id: item?.id ?? `fridge-${Date.now()}`, name: name.trim(), normalizedName: normalizeIngredient(name), quantity: Number(quantity), unit: unit.trim() || "份", zone, addedAt: item?.addedAt ?? new Date().toISOString() }); };
  return <BottomSheet open onOpenChange={(open) => !open && onClose()} title={item ? `编辑${item.name}` : "放入冰箱食材"} description={item ? "名称、数量、单位和存放区都可以修改" : "自己家里有什么，就把什么放进来"} snap={0.66}><div className="form-stack"><label className="field"><span>食材名称</span><KeyboardInput value={name} onChange={(event) => { setName(event.target.value); setError(""); }} placeholder="比如：番茄" /></label><div className="field-row"><label className="field"><span>数量</span><KeyboardInput inputMode="decimal" value={quantity} onChange={(event) => { setQuantity(event.target.value); setError(""); }} /></label><label className="field"><span>单位</span><KeyboardInput value={unit} onChange={(event) => setUnit(event.target.value)} placeholder="个、盒、袋" /></label></div><label className="field"><span>存放区域</span><select value={zone} onChange={(event) => setZone(event.target.value as "冷藏" | "冷冻")}><option>冷藏</option><option>冷冻</option></select></label>{error && <p className="form-error">{error}</p>}<button className="primary-button" onClick={submit}>{item ? "保存食材修改" : "放进冰箱"}</button>{item && onDelete && <button className="fridge-delete-button" onClick={() => { if (window.confirm(`从冰箱移除“${item.name}”？`)) onDelete(); }}><TrashIcon /> 从冰箱移除</button>}</div></BottomSheet>;
}

function OrderDetailSheet({ order, onClose }: { order: Order | null; onClose: () => void }) { if (!order) return null; return <BottomSheet open onOpenChange={(open) => !open && onClose()} title={`${order.memberSnapshot.name}的订单`} description={`${formatDate(order.createdAt)} · #${order.id}`} snap={0.76}>{(order.mealDate || order.mealType) && <div className="order-meal-meta"><span>用餐日期 <b>{order.mealDate ?? "未填写"}</b></span><span>用餐类型 <b>{order.mealType ?? "未填写"}</b></span></div>}<div className="sheet-list">{order.items.map((item) => <div className="sheet-row" key={item.dishId}><img src={item.image} alt="" /><div><strong>{item.name}</strong><small>¥{item.price} × {item.qty}</small></div><b>¥{item.price * item.qty}</b></div>)}</div>{order.note && <blockquote className="order-note">“{order.note}”</blockquote>}<div className="sheet-total"><span>{order.status}</span><strong>¥{order.total}</strong></div></BottomSheet>; }

function FullPanel({ title, eyebrow, onClose, children }: { title: string; eyebrow: string; onClose: () => void; children: ReactNode }) { const keyboard = useKeyboard(); return <section className="full-panel"><header><button className="icon-button" onClick={() => { keyboard.hide(); onClose(); }} aria-label="返回"><ChevronLeftIcon /></button><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2></div><span className="header-spacer" /></header><MobileScroll className="panel-scroll"><main>{children}</main></MobileScroll></section>; }

function WheelPanel({ dishes, favorites, onAdd }: { dishes: Dish[]; favorites: string[]; onAdd: (dish: Dish) => void }) {
  const [spinning, setSpinning] = useState(false); const [rotation, setRotation] = useState(0); const [result, setResult] = useState<Dish | null>(null); const [onlyFavorites, setOnlyFavorites] = useState(false);
  const categoryIcons: Record<Category, string> = { 主食: "🍚", 肉菜: "🍖", 鱼虾: "🦐", 蛋类: "🍳", 素菜: "🥬", 汤粥: "🥣" };
  const spin = () => { if (spinning) return; const pool = onlyFavorites ? dishes.filter((dish) => favorites.includes(dish.id)) : dishes; const available = foodCategories.filter((category) => pool.some((dish) => dish.category === category)); if (!available.length) { setResult(null); return; } const chosenCategory = available[Math.floor(Math.random() * available.length)]; const categoryPool = pool.filter((dish) => dish.category === chosenCategory); const chosen = categoryPool[Math.floor(Math.random() * categoryPool.length)]; setSpinning(true); setResult(null); setRotation((value) => value + 1440 + Math.floor(Math.random() * 360)); window.setTimeout(() => { setResult(chosen); setSpinning(false); }, 1500); };
  return <div className="wheel-panel"><p>六大菜系都在转盘里，今天的菜单交给好运气。</p><label className="toggle-row"><input type="checkbox" checked={onlyFavorites} onChange={(event) => setOnlyFavorites(event.target.checked)} /><span>只从当前成员收藏中抽取</span></label><div className={`wheel-stage ${spinning ? "is-spinning" : ""}`}><DrawingPinIcon className="wheel-pin" /><div className="wheel-lights" aria-hidden="true">{Array.from({ length: 12 }, (_, index) => <i key={index} style={{ "--light-index": index } as CSSProperties} />)}</div><div className="wheel-disc" style={{ transform: `rotate(${rotation}deg)` }} aria-hidden="true">{foodCategories.map((item, index) => <span className="wheel-segment-label" key={item} style={{ "--wheel-index": index } as CSSProperties}><b>{categoryIcons[item]}</b>{item}</span>)}</div><button onClick={spin} disabled={spinning}><MagicWandIcon />{spinning ? "开奖中" : "转一转"}</button></div><div className="wheel-legend">{foodCategories.map((item) => <span key={item}>{categoryIcons[item]} {item}</span>)}</div>{result ? <article className="wheel-result winner"><img src={result.image} alt={result.name} /><div><span>🎉 今天就吃它</span><strong>{result.name}</strong><small>{result.category} · {result.ingredients.join("、")}</small></div><button onClick={() => onAdd(result)}><PlusIcon /> 加入</button></article> : <p className="wheel-hint">{onlyFavorites && !favorites.length ? "还没有收藏菜品，先去收藏几道吧。" : "按下“转一转”，看看今天和哪道菜有缘。"}</p>}</div>;
}

function StatsPanel({ data }: { data: AppState }) {
  const [days, setDays] = useState(7);
  const cutoff = Date.now() - days * 86400000;
  const orders = data.orders.filter((order) => new Date(order.createdAt).getTime() >= cutoff);
  const dishCounts = new Map<string, number>(); const memberCounts = new Map<string, number>(); const categoryCounts = new Map<string, number>();
  const addDishCount = (name: string, category: string, qty: number) => { dishCounts.set(name, (dishCounts.get(name) ?? 0) + qty); categoryCounts.set(category, (categoryCounts.get(category) ?? 0) + qty); };
  orders.forEach((order) => { let orderQty = 0; order.items.forEach((item) => { addDishCount(item.name, item.category, item.qty); orderQty += item.qty; }); memberCounts.set(order.memberSnapshot.name, (memberCounts.get(order.memberSnapshot.name) ?? 0) + orderQty); });
  let liveCartTotal = 0;
  data.members.forEach((member) => { const cart = data.carts[member.id] ?? {}; let memberQty = 0; Object.entries(cart).forEach(([dishId, qty]) => { const dish = data.dishes.find((item) => item.id === dishId); if (!dish || qty <= 0) return; addDishCount(dish.name, dish.category, qty); memberQty += qty; liveCartTotal += qty; }); memberCounts.set(member.name, (memberCounts.get(member.name) ?? 0) + memberQty); });
  const ranking = [...dishCounts.entries()].sort((a, b) => (b[1] - a[1]) || a[0].localeCompare(b[0], "zh-CN")).slice(0, 9);
  const max = Math.max(1, ...ranking.map((item) => item[1]));
  const total = [...dishCounts.values()].reduce((sum, value) => sum + value, 0);
  const rangeLabel = days === 7 ? "一周" : days === 15 ? "半个月" : "一个月";
  const barColors = ["#f29abb", "#8fcce3", "#ffd982", "#9edfc0", "#cbb7ef", "#f2b2ce", "#99cfe5", "#f6d98e", "#b6e7c5"];
  return <div className="stats-panel">
    <div className="stats-range-tabs" aria-label="统计周期">{[[7, "一周"], [15, "半个月"], [30, "一个月"]].map(([value, label]) => <button key={value} aria-pressed={days === value} className={days === value ? "active" : ""} onClick={() => setDays(Number(value))}>{label}</button>)}</div>
    {ranking.length ? <>
      <section className="popularity-chart" aria-label={`${rangeLabel}菜品点餐次数`}>
        <header><div><span>POPULAR PICKS</span><strong>菜品人气进度</strong></div><small><BarChartIcon /> 自动更新</small></header>
        <div className="chart-scale"><span>0</span><span>{Math.max(1, Math.ceil(max / 2))}</span><span>{max}</span></div>
        <div className="stats-bar-list">{ranking.map(([name, value], index) => <div className="stats-bar-row" key={`${days}-${total}-${name}`}><span title={name}>{name}</span><i><em className="stats-bar-fill" style={{ "--bar-width": `${Math.max(12, (value / max) * 100)}%`, "--bar-color": barColors[index % barColors.length], "--bar-delay": `${index * 55}ms` } as CSSProperties} /></i><strong>{value}</strong></div>)}</div>
      </section>
      <section className="stats-insight"><BarChartIcon /><p>在<strong>{rangeLabel}</strong>内，共点菜 <b>{total}</b> 份。最受欢迎的是 <b>{ranking[0][0]}</b>（{ranking[0][1]} 份）。{liveCartTotal > 0 && <>当前购物车里的 <b>{liveCartTotal}</b> 份也已实时计入。</>}</p></section>
      <section className="stat-summary compact"><article><span>点菜份数</span><strong>{total}</strong><small>含当前购物车</small></article><article><span>已提交订单</span><strong>{orders.length}</strong><small>{rangeLabel}内</small></article><article><span>人气王</span><strong className="dish-winner">{ranking[0][0]}</strong><small>{ranking[0][1]}份</small></article></section>
      <div className="panel-heading"><span>成员点餐</span><small>订单与购物车实时合计</small></div><section className="member-stats">{data.members.map((member) => <article key={member.id}><img src={member.avatar} alt="" /><span>{member.name}</span><strong>{memberCounts.get(member.name) ?? 0}份</strong></article>)}</section>
      <div className="category-summary">{foodCategories.map((category) => <span key={category}><b>{categoryCounts.get(category) ?? 0}</b>{category}</span>)}</div>
    </> : <Empty title="还没有统计数据" copy="从菜单点一道菜，彩色进度条就会立即从左侧出现。" icon={<BarChartIcon />} />}
  </div>;
}

function ManagePanel({ dishes, onAdd, onEdit, onDelete }: { dishes: Dish[]; onAdd: () => void; onEdit: (dish: Dish) => void; onDelete: (dish: Dish) => void }) { const [query, setQuery] = useState(""); const visible = dishes.filter((dish) => dish.name.includes(query.trim())); return <div className="manage-panel"><button className="new-dish" onClick={onAdd}><span><PlusIcon /></span><div><strong>添加一道新菜</strong><small>照片、食材和价格都可以自己设</small></div><ChevronRightIcon /></button><label className="search-box"><MagnifyingGlassIcon /><KeyboardInput value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索要修改的菜" /><span>{visible.length}</span></label><section className="manage-list">{visible.map((dish) => <article key={dish.id}><img src={dish.image} alt={dish.name} /><div><strong>{dish.name}</strong><span>{dish.category} · ¥{dish.price} · {dish.ingredients.slice(0, 2).join("、")}</span></div><button onClick={() => onEdit(dish)} aria-label={`编辑${dish.name}`}><Pencil2Icon /></button><button className="danger" onClick={() => onDelete(dish)} aria-label={`删除${dish.name}`}><TrashIcon /></button></article>)}</section></div>; }

function MembersPanel({ members, onAdd, onEdit, onDelete }: { members: Member[]; onAdd: () => void; onEdit: (member: Member) => void; onDelete: (member: Member) => void }) { return <div className="members-panel"><p>每个人都有独立购物车和收藏。可以新增成员，也可以修改头像、称呼、颜色和忌口。</p><button className="new-member-button" onClick={onAdd}><span><PlusIcon /></span><div><strong>添加家庭成员</strong><small>欢迎新的点餐人</small></div><ChevronRightIcon /></button>{members.map((member) => <article key={member.id} style={{ "--member-color": member.color } as CSSProperties}><button className="member-edit-main" onClick={() => onEdit(member)}><img src={member.avatar} alt={member.name} /><div><strong>{member.name}</strong><span>{[...member.dietaryTags, ...member.allergyTags].join(" · ") || "还没有忌口提醒"}</span></div><Pencil2Icon /></button><button className="member-delete" onClick={() => onDelete(member)} aria-label={`删除${member.name}`}><TrashIcon /></button></article>)}</div>; }

function ShoppingPanel({ data, setData }: { data: AppState; setData: React.Dispatch<React.SetStateAction<AppState>> }) {
  const [name, setName] = useState(""); const add = () => { const value = name.trim(); if (!value) return; setData((state) => ({ ...state, shoppingItems: [...state.shoppingItems, { id: `shop-${Date.now()}`, name: value, checked: false, sourceDishIds: [] }] })); setName(""); };
  return <div className="shopping-panel"><div className="shopping-add"><KeyboardInput value={name} onChange={(event) => setName(event.target.value)} placeholder="手工添加食材" /><button onClick={add}><PlusIcon /></button></div><div className="shopping-note"><DrawingPinIcon /><span>出门买菜前勾一遍，家里就不会重复买啦。</span></div>{data.shoppingItems.length ? <section>{data.shoppingItems.map((item) => <article key={item.id} className={item.checked ? "checked" : ""}><button className="check-button" onClick={() => setData((state) => ({ ...state, shoppingItems: state.shoppingItems.map((entry) => entry.id === item.id ? { ...entry, checked: !entry.checked } : entry) }))}>{item.checked && <CheckIcon />}</button><div><strong>{item.name}</strong><span>{item.sourceDishIds.length ? `来自 ${item.sourceDishIds.map((id) => data.dishes.find((dish) => dish.id === id)?.name).filter(Boolean).join("、")}` : "手工添加"}</span></div><button className="trash-button" onClick={() => setData((state) => ({ ...state, shoppingItems: state.shoppingItems.filter((entry) => entry.id !== item.id) }))}><TrashIcon /></button></article>)}</section> : <Empty title="采购清单还是空的" copy="可以手工添加，或从冰箱匹配里补齐缺少食材。" icon={<BackpackIcon />} />}{data.shoppingItems.some((item) => item.checked) && <button className="outline-wide" onClick={() => setData((state) => ({ ...state, shoppingItems: state.shoppingItems.filter((item) => !item.checked) }))}>清除已完成</button>}</div>;
}

function NavButton({ active, icon, label, badge, onClick }: { active: boolean; icon: ReactNode; label: string; badge?: number; onClick: () => void }) { return <button className={active ? "active" : ""} onClick={onClick}>{icon}<span>{label}</span>{Boolean(badge) && <b>{badge! > 99 ? "99+" : badge}</b>}</button>; }
function Quantity({ value, onMinus, onPlus }: { value: number; onMinus: () => void; onPlus: () => void }) { return <div className="quantity"><button onClick={onMinus} aria-label="减少"><MinusIcon /></button><span>{value}</span><button onClick={onPlus} aria-label="增加"><PlusIcon /></button></div>; }
function Empty({ title, copy, icon, action, onAction, tall }: { title: string; copy: string; icon: ReactNode; action?: string; onAction?: () => void; tall?: boolean }) { return <div className={`empty-state ${tall ? "tall" : ""}`}><span>{icon}</span><h3>{title}</h3><p>{copy}</p>{action && <button onClick={onAction}>{action}</button>}</div>; }
const splitTags = (value: string) => value.split(/[、,，]/).map((item) => item.trim()).filter(Boolean);
const formatDate = (value: string) => new Date(value).toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });
