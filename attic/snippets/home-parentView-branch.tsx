// Removed from Home.tsx: App.tsx already shows Parent for #parent, so this branch never ran.
// It also put a hook after an early return.
  const [parentView, setParentView] = useState(() => location.hash === '#parent')
  useEffect(() => {
    const onHash = () => setParentView(location.hash === '#parent')
    addEventListener('hashchange', onHash)
    return () => removeEventListener('hashchange', onHash)
  }, [])
  if (parentView) {
    return (
      <Parent
        onBack={() => {
          location.hash = ''
          setParentView(false)
        }}
      />
    )
  }
