import React, { useEffect, useState } from 'react'
import './App.css'

function App() {
  const [coins, setCoins] = useState([])
  const [totalPages, setTotalPages] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [searchTerm, setSearchTerm] = useState('')
  const [sortOrder, setSortOrder] = useState('market_cap_desc')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [favourites, setFavourites] = useState(() => {
    const saved = localStorage.getItem('cryptoFavourites')
    return saved ? JSON.parse(saved) : []
  })
  const [showFavouritesOnly, setShowFavouritesOnly] = useState(false)
  const [lastUpdated, setLastUpdated] = useState(null)

  useEffect(() => {
    const fetchCoinList = async () => {
      try {
        const response = await fetch('https://api.coingecko.com/api/v3/coins/')
        if (!response.ok) throw new Error('Failed to fetch coin list')
        const data = await response.json()
        setTotalPages(Math.ceil(data.length / 20))
      } catch (err) {
        setError('Failed to load coin list: ' + err.message)
      }
    }
    fetchCoinList()
  }, [])


  useEffect(() => {
    const fetchCoins = async () => {
      setLoading(true)
      setError(null)
      try {
        const response = await fetch(
          `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=${sortOrder}&per_page=20&page=${currentPage}&sparkline=false`
        )
        if (!response.ok) throw new Error('Failed to fetch coins')
        const data = await response.json()
        setCoins(data)
        setLastUpdated(new Date())
      } catch (err) {
        setError('Failed to load coins: ' + err.message)
      } finally {
        setLoading(false)
      }
    }
    if (totalPages > 0) {
      fetchCoins()
    }
  }, [currentPage, sortOrder, totalPages])

  useEffect(() => {
    localStorage.setItem('cryptoFavourites', JSON.stringify(favourites))
  }, [favourites])

  const toggleFavourite = (coinId) => {
    setFavourites(prev =>
      prev.includes(coinId)
        ? prev.filter(id => id !== coinId)
        : [...prev, coinId]

    )
  }

  const handleSort = (newSort) => {
    if (newSort !== sortOrder) {
      setSortOrder(newSort)
      setCurrentPage(1)
    }
  }

  const handleRefresh = () => {
    const fetchCoins = async () => {
      setLoading(true)
      setError(null)
      try {
        const response = await fetch(
          `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=${sortOrder}&per_page=20&page=${currentPage}&sparkline=false`
        )
        if (!response.ok) throw new Error('Failed to fetch coins')
        const data = await response.json()
        setCoins(data)
        searchTerm(data);
        setLastUpdated(new Date())
      } catch (err) {
        setError('Failed to load coins: ' + err.message)
      } finally {
        setLoading(false)
        setLoading(true);
      }
    }
    fetchCoins()
  }

  const filteredCoins = coins.filter(coin =>
    (!showFavouritesOnly || favourites.includes(coin.id)) &&
    (coin.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
     coin.symbol.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  const formatPrice = (price) => {
    return '$' + price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  

  const formatTime = (date) => {
    if (!date) return ''
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-top">
          <h1>CryptoTrack</h1>
          <button className="refresh-btn" onClick={handleRefresh} disabled={loading}>
            Rerresh
          </button>
        </div>
        {lastUpdated && <p className="last-updated">Last updated at {formatTime(lastUpdated)}</p>}
      </header>

      <div className="controls">
        <input
          type="text"
          placeholder="Search name or symbol..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />

        <div className="sort-buttons">
          <button
            className={`sort-btn ${sortOrder === 'market_cap_desc' ? 'active' : ''}`}
            onClick={() => handleSort('market_cap_desc')}
          >
            Market cap
          </button>
          <button
            className={`sort-btn ${sortOrder === 'price_desc' ? 'active' : ''}`}
            onClick={() => handleSort('price_desc')}
          >
            Price
          </button>
          <button
            className={`sort-btn ${sortOrder === 'hour_24_desc' ? 'active' : ''}`}
            onClick={() => handleSort('hour_24_desc')}
          >
            24h change
          </button>
        </div>

        <button
          className={`favourites-toggle ${showFavouritesOnly ? 'active' : ''}`}
          onClick={() => setShowFavouritesOnly(!showFavouritesOnly)}
        >
          *Favourites only
        </button>
      </div>

      {error && (
        <div className="error-message">
          <p>{error}</p>
          <button onClick={handleRefresh}>Rerry</button>
        </div>
      )}

      {loading && <div className="loading">Loading coins...</div>}

      {!loading && filteredCoins.length > 0 && (
        <>
          <p className="coin-count">
            Showing {filteredCoins.length} of {coins.length} coins — sorted by{' '}
            {sortOrder === 'market_cap_desc' ? 'market cap' : sortOrder === 'price_desc' ? 'price' : '24h change'}
          </p>

          <div className="coins-grid">
            {filteredCoins.map((coin) => (
              <div key={coin.id} className="coin-card">
                <div className="coin-header">
                  <div className="coin-info">
                    <img src={coin.image} alt={coin.name} className="coin-logo" />
                    <div className="coin-names">
                      <h3>{coin.name}</h3>
                      <p className="symbol">{coin.symbol.toUpperCase()}</p>
                    </div>
                  </div>
                  <button
                    className={`favourite-btn ${favourites.includes(coin.id) ? 'favourited' : ''}`}
                    onClick={() => toggleFavourite(coin.id)}
                  >
                    *
                  </button>
                </div>

                <div className="coin-body">
                  <div className="price-section">
                    <span className="price">{formatPrice(coin.current_price)}</span>
                    {coin.market_cap_rank && (
                      <span className="rank">#{coin.market_cap_rank}</span>
                    )}
                  </div>

                  <div className={`change-pill ${coin.price_change_percentage_24h >= 0 ? 'positive' : 'negative'}`}>
                    {coin.price_change_percentage_24h >= 0 ? '▲' : '▼'}
                    {coin.price_change_percentage_24h.toFixed(2)}%
                  </div>

                  {coin.market_cap && (
                    <p className="market-cap">Market cap: {formatMarketCap(coin.market_cap)}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {!loading && filteredCoins.length === 0 && !error && (
        <div className="no-results">
          <p>
            {searchTerm || showFavouritesOnly
              ? 'No coins match your search or filter.'
              : 'No coins to display.'}
          </p>
        </div>
      )}

      {totalPages > 2 && !showFavouritesOnly && (
        <div className="pagination">
          <button
            className="page-btn"
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
          >
            Previous
          </button>

          <span className="page-info">
            Page {currentPage} of {totalPages}
          </span>

          <button
            className="page-btn"
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
          >
            Next 
          </button>
        </div>
      )}
    </div>
  )
}

export default App