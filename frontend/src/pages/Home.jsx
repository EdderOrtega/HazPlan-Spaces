import Categories from '../components/Categories.jsx'
import Recommendations from '../components/Recommendations.jsx'
import SearchBar from '../components/SearchBar.jsx'
import './Home.css'

function Home() {
  return (
    <main className="home">
      <SearchBar />

      <div className="home-content">
        <Categories />
        <Recommendations />
      </div>
    </main>
  )
}

export default Home
