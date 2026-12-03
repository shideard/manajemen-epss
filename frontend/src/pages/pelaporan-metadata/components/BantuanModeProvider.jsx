import bantuanModeContext from './bantuanModeContext'

/**
 * Menyimpan flag `hanyaBaca` untuk semua komponen bantuan di dalam wizard,
 * agar step-step tidak perlu menerima prop tambahan satu per satu.
 */
export function BantuanModeProvider({ hanyaBaca, children }) {
  return (
    <bantuanModeContext.Provider value={{ hanyaBaca }}>
      {children}
    </bantuanModeContext.Provider>
  )
}

export default BantuanModeProvider
