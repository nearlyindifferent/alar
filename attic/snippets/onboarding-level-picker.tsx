            <p className="onb-ask">What are you studying for?</p>
            <div className="onb-levels" role="radiogroup" aria-label="Your level">
              {LEVELS.map(l => <button key={l} type="button" role="radio" aria-checked={level === l} className={level === l ? 'on' : ''} onClick={() => { cue('pick'); setLevel(l) }}>{l}</button>)}
            </div>
