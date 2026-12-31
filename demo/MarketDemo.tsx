import { useState } from "react";
import { BadgeCheck, ExternalLink } from "lucide-react";
import {
  ActiveFilters,
  Alert,
  CatalogHero,
  CatalogLayout,
  DetailList,
  FacetFilters,
  ProductCard,
  ProductGrid,
  ProductLogo,
  ProductPage,
  ProductShelf,
  useCatalog,
  type Facet,
} from "../src";
import { MarketBackground } from "./MarketBackground";

type Product = {
  name: string;
  vendor: string;
  about: string;
  category: string;
  kind: "Сервис" | "Плагин" | "Образ машины";
  works: string[];
  private?: boolean;
};

const make = (
  category: string,
  kind: Product["kind"],
  name: string,
  vendor: string,
  about: string,
  works: string[] = ["API"],
): Product => ({ category, kind, name, vendor, about, works });

const products: Product[] = [
  {
    ...make("ИИ-агенты", "Сервис", "Маркетинг-агент", "Северный свет",
      "Отвечает на вопросы о кампаниях и предлагает, что поправить.",
      ["API", "Webhooks"]),
    private: true,
  },
  make("ИИ-агенты", "Сервис", "Помощник поддержки", "Линия", "Разбирает обращения по вашей базе знаний."),
  make("ИИ-агенты", "Сервис", "Проверка контрагентов", "Реестр плюс", "Проверяет компанию перед договором.", ["API", "Экспорт"]),
  make("ИИ-агенты", "Плагин", "Тарифный расчётчик", "Пять углов", "Считает сложные тарифы по описанию груза."),
  make("ИИ-агенты", "Плагин", "Конструктор приложений", "Кубик", "Собирает прототип по описанию.", ["Webhooks"]),
  make("ИИ-агенты", "Сервис", "Сводки встреч", "Тихий час", "Пишет итоги и задачи после созвона.", ["Экспорт"]),
  make("Аналитика", "Сервис", "Карта кликов", "Маяк", "Показывает, где и когда кликают.", ["API", "Экспорт"]),
  make("Аналитика", "Плагин", "Когорты", "Маяк", "Удержание по неделям без запросов."),
  make("Аналитика", "Образ машины", "Колоночная база", "Штабель", "Готовый сервер для событий.", []),
  make("Аналитика", "Сервис", "Прогноз спроса", "Пять углов", "Прогноз продаж на четыре недели.", ["API"]),
  make("Реклама", "Сервис", "Охваты", "Северный свет", "Считает пересечение аудиторий.", ["API"]),
  make("Реклама", "Плагин", "Баннерная студия", "Кубик", "Варианты баннеров под размеры площадок.", ["Экспорт"]),
  make("Реклама", "Сервис", "Антифрод", "Заслон", "Отсекает накрученные переходы.", ["API", "Webhooks"]),
  make("Инфраструктура", "Образ машины", "Очередь задач", "Штабель", "Надёжная очередь для фоновых работ.", []),
  make("Инфраструктура", "Сервис", "Резервные копии", "Заслон", "Копии по расписанию и проверка восстановления.", ["Webhooks"]),
  make("Инфраструктура", "Образ машины", "Поисковый сервер", "Линия", "Полнотекстовый поиск из коробки.", ["API"]),
];

const facets: Facet<Product>[] = [
  { id: "category", title: "Категория", values: (p) => p.category },
  { id: "kind", title: "Тип", values: (p) => p.kind },
  { id: "works", title: "Работает с", values: (p) => p.works },
];
const searched = (p: Product) => `${p.name} ${p.vendor} ${p.about}`;
const categories = [...new Set(products.map((p) => p.category))];
const colors = ["#c2452d", "#2563c9", "#a16207", "#0f766e", "#7c3aed"];
const logo = (product: Product, large?: boolean) => (
  <ProductLogo
    name={product.name}
    large={large}
    color={colors[product.vendor.length % colors.length]}
  />
);

type Section = "overview" | "pricing" | "support";

export function MarketDemo() {
  const catalog = useCatalog(products, facets, searched);
  const [open, setOpen] = useState<Product | null>(null);
  const [section, setSection] = useState<Section>("overview");
  const [asked, setAsked] = useState(false);
  const card = (product: Product) => (
    <ProductCard
      key={product.name}
      name={product.name}
      vendor={product.vendor}
      description={product.about}
      logo={logo(product)}
      tags={product.works}
      note={product.kind}
      onOpen={() => {
        setSection("overview");
        setAsked(false);
        setOpen(product);
      }}
    />
  );

  if (open)
    return (
      <ProductPage<Section>
        key={open.name}
        onBack={() => setOpen(null)}
        notice={
          asked ? (
            <Alert tone="success" title="Заявка отправлена">
              Это демо: на самом деле никуда ничего не ушло.
            </Alert>
          ) : (
            open.private && (
              <Alert>Продукт доступен только по частному предложению.</Alert>
            )
          )
        }
        logo={logo(open, true)}
        name={open.name}
        vendor={open.vendor}
        tagline={open.about}
        actions={[
          {
            label: open.private ? "Связаться с продавцом" : "Подключить",
            primary: true,
            disabled: asked,
            onSelect: () => setAsked(true),
          },
        ]}
        tabsLabel="Разделы продукта"
        value={section}
        onChange={setSection}
        tabs={[
          {
            id: "overview",
            label: "Обзор",
            content: (
              <div className="max-w-prose space-y-2 text-[13px]">
                <p>{open.about}</p>
                <p className="text-muted">
                  Управляемый сервис: продавец размещает и поддерживает его сам,
                  а оплата идёт общим счётом.
                </p>
              </div>
            ),
          },
          {
            id: "pricing",
            label: "Цены",
            content: (
              <p className="text-xs text-muted">
                {open.private
                  ? "Цена обсуждается с продавцом."
                  : "Первые 14 дней бесплатно, дальше по расходу."}
              </p>
            ),
          },
          {
            id: "support",
            label: "Поддержка",
            content: (
              <p className="text-xs text-muted">
                Отвечает продавец: {open.vendor}.
              </p>
            ),
          },
        ]}
        aside={
          <>
            <DetailList
              title="Подробности"
              items={[
                { label: "Тип", value: open.kind },
                { label: "Категория", value: open.category },
                { label: "Обновлён", value: "16.12.2026" },
              ]}
            />
            {open.works.length > 0 && (
              <DetailList
                title="Работает с"
                items={open.works.map((name) => ({
                  value: name,
                  icon: <BadgeCheck size={14} className="text-leaf" />,
                }))}
              />
            )}
          </>
        }
      />
    );

  return (
    <CatalogLayout
      hero={
        <CatalogHero
          title="Маркетплейс"
          subtitle="Находите, подключайте и управляйте в пару кликов"
          query={catalog.query}
          onQueryChange={catalog.setQuery}
          searchLabel="Найти продукт или продавца"
          background={<MarketBackground />}
        />
      }
      links={
        <p className="flex items-center gap-1.5 px-1 text-xs text-muted">
          <ExternalLink size={13} />
          Мои продукты и заказы
        </p>
      }
      filters={
        <FacetFilters groups={catalog.groups} onToggle={catalog.toggle} />
      }
    >
      {catalog.active ? (
        <>
          <ActiveFilters
            groups={catalog.groups}
            onToggle={catalog.toggle}
            onReset={catalog.reset}
          />
          <p role="status" className="px-1 text-xs text-muted">
            {catalog.results.length
              ? "Найдено: " + catalog.results.length
              : "Ничего не нашлось. Уберите часть фильтров."}
          </p>
          <ProductGrid>{catalog.results.map(card)}</ProductGrid>
        </>
      ) : (
        categories.map((category) => {
          const items = products.filter((p) => p.category === category);
          return (
            <ProductShelf
              key={category}
              title={category}
              count={items.length}
              onViewAll={() => catalog.only("category", category)}
            >
              {items.map(card)}
            </ProductShelf>
          );
        })
      )}
    </CatalogLayout>
  );
}
