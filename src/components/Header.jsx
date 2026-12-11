import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useCart } from '../CartContext.jsx';
import { formatPrice } from '../format.js';
import { moveHighlight, splitMatch } from '../suggestions.js';
import { useDebouncedValue } from '../useDebouncedValue.js';
import Logo from './Logo.jsx';

export const CATEGORIES = ['Grocery', 'Electronics', 'Home & Kitchen', 'Books'];
export const SUGGEST_DELAY_MS = 300;
const MIN_CHARS = 2;

export default function Header({ user, onLogout }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { totalItems } = useCart();
  const [query, setQuery] = useState(params.get('q') || '');
  const [category, setCategory] = useState(params.get('category') || '');
  // Search suggestions: fetched only once typing pauses (debounced).
  const debouncedQuery = useDebouncedValue(query.trim(), SUGGEST_DELAY_MS);
  const [suggestions, setSuggestions] = useState([]);
  const [suggestOpen, setSuggestOpen] = useState(false); // opens when the shopper types
  const [activeIndex, setActiveIndex] = useState(-1); // highlighted with the arrow keys

  useEffect(() => {
    if (debouncedQuery.length < MIN_CHARS) {
      setSuggestions([]);
      return undefined;
    }
    let current = true; // ignore answers that arrive after the text changed again
    api.suggest(debouncedQuery, category).then(
      (list) => {
        if (current) {
          setSuggestions(list);
          setActiveIndex(-1);
        }
      },
      () => current && setSuggestions([]) // suggestions are optional: fail quietly
    );
    return () => {
      current = false;
    };
  }, [debouncedQuery, category]);

  // Keep the search box in step with the address (e.g. after clicking a category).
  useEffect(() => {
    setQuery(params.get('q') || '');
    setCategory(params.get('category') || '');
  }, [params]);

  const goTo = (next) => {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(next)) if (value) search.set(key, value);
    const qs = search.toString();
    navigate(qs ? `/home?${qs}` : '/home');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setSuggestOpen(false);
    goTo({ q: query.trim(), category });
  };

  const showSuggestions = suggestOpen && query.trim().length >= MIN_CHARS && suggestions.length > 0;

  const pickSuggestion = (product) => {
    setSuggestOpen(false);
    navigate(`/product/${product.id}`);
  };

  const handleSearchKeyDown = (e) => {
    if (!showSuggestions) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); // don't move the text cursor
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex((i) => moveHighlight(i, step, suggestions.length));
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault(); // open the highlighted product instead of searching
      pickSuggestion(suggestions[activeIndex]);
    } else if (e.key === 'Escape') {
      setSuggestOpen(false);
      setActiveIndex(-1);
    }
  };

  const firstName = user.email.split('@')[0];
  const activeCategory = params.get('category') || '';
  const dealsActive = params.get('deals') === '1';

  return (
    <header className="site-header">
      <div className="header-main">
        <Link to="/home" className="header-logo" aria-label="Shopcart home">
          <Logo />
        </Link>

        <form className="search" onSubmit={handleSearch} role="search">
          <select
            id="search-category"
            aria-label="Search in category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">All</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            id="search-query"
            type="search"
            placeholder="Search Shopcart"
            aria-label="Search products"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={showSuggestions}
            aria-controls="search-suggestions"
            aria-activedescendant={showSuggestions && activeIndex >= 0 ? `suggestion-${suggestions[activeIndex].id}` : undefined}
            autoComplete="off"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSuggestOpen(true);
              setActiveIndex(-1); // new text: start again from the box
            }}
            onKeyDown={handleSearchKeyDown}
            onBlur={() => setSuggestOpen(false)}
          />
          <button type="submit" className="search-button">Search</button>
          {showSuggestions && (
            <ul id="search-suggestions" className="search-suggestions" role="listbox" aria-label="Search suggestions">
              {suggestions.map((p, i) => {
                const { before, match, after } = splitMatch(p.name, query);
                return (
                  <li
                    key={p.id}
                    id={`suggestion-${p.id}`}
                    role="option"
                    aria-selected={i === activeIndex}
                    className={i === activeIndex ? 'active' : ''}
                    onMouseDown={(e) => e.preventDefault()} /* keep focus in the box so blur doesn't close the list first */
                    onClick={() => pickSuggestion(p)}
                    onMouseEnter={() => setActiveIndex(i)}
                  >
                    <span className="suggestion-emoji" aria-hidden="true">{p.emoji}</span>
                    <span className="suggestion-name">
                      {before}<strong>{match}</strong>{after}
                    </span>
                    <span className="suggestion-meta">{p.category} · {formatPrice(p.price)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </form>
        <p className="visually-hidden" aria-live="polite">
          {showSuggestions ? `${suggestions.length} suggestions. Use the up and down arrows to choose.` : ''}
        </p>

        <div className="header-account">
          <span className="header-small">Hello, {firstName}</span>
          <button type="button" className="header-link-button" onClick={onLogout}>
            Sign out
          </button>
        </div>

        <Link to="/orders" className="header-block">
          <span className="header-small">Returns</span>
          <span className="header-strong">&amp; Orders</span>
        </Link>

        <Link to="/cart" className="header-cart">
          <span className="cart-count">{totalItems}</span>
          <span className="visually-hidden">{totalItems === 1 ? ' item in' : ' items in'}</span>
          <span className="header-strong">Cart</span>
        </Link>
      </div>

      <nav className="header-nav" aria-label="Departments">
        <button type="button" className={!activeCategory && !dealsActive ? 'active' : ''} onClick={() => goTo({})}>
          All
        </button>
        <button type="button" className={dealsActive ? 'active' : ''} onClick={() => goTo({ deals: '1' })}>
          Today's Deals
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            className={activeCategory === c ? 'active' : ''}
            onClick={() => goTo({ category: c })}
          >
            {c}
          </button>
        ))}
      </nav>
    </header>
  );
}
